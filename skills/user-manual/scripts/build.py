#!/usr/bin/env python3
"""Builds a user manual: a tagged PDF and, when asked, a web edition, from its pages and captures.

Usage: build.py <manual.json> [--lang en] [--no-pdf] [--no-web] [--no-clips]

Reads manual.json, shots.json, <lang>/<page>.md and what capture.mjs wrote under build/.
Writes, for each language:
  build/<lang>/manual.html                the book as HTML, which the PDF is printed from
  build/<lang>/<app>-manual-<lang>.pdf    the PDF: A5 for phone apps, A4 for desk apps
  build/web/<lang>/index.html             the web edition, when web.enabled (or --web)
Every picture comes from build/: a page citing a picture that capture.mjs has not taken stops the build.
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import html
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import unquote, urlparse

SCRIPTS = Path(__file__).resolve().parent
ASSETS = SCRIPTS.parent / "assets"


class BuildError(Exception):
    """A problem the person building the manual must fix; the message says where and what."""


# The manual's own words, around the client's pages. French follows the same rules as the pages.
STRINGS = {
    "en": {
        "user_manual": "User manual",
        "contents": "Contents",
        "if_you_see": "If you see",
        "alerts": {"NOTE": "Good to know", "TIP": "Tip", "IMPORTANT": "Important", "WARNING": "Careful", "CAUTION": "Careful"},
        "scan": "Scan to watch it move",
        "on_your_phone": "This guide on your phone",
        "demo_note": "The names and numbers in this guide’s pictures are examples. Your screens show your own data.",
        "gif": "Download the animation (GIF)",
        "frame_alt": "{alt}, picture {k} of {n}",
        "cover_alt": "The {app} app",
        "months": ["January", "February", "March", "April", "May", "June", "July", "August", "September",
                   "October", "November", "December"],
        "title": "{app}: {kind}",
    },
    "fr": {
        "user_manual": "Guide d’utilisation",
        "contents": "Sommaire",
        "if_you_see": "Si vous voyez",
        "alerts": {"NOTE": "Bon à savoir", "TIP": "Astuce", "IMPORTANT": "Important", "WARNING": "Attention",
                   "CAUTION": "Attention"},
        "scan": "Scannez pour voir l’animation",
        "on_your_phone": "Ce guide sur votre téléphone",
        "demo_note": "Les noms et les chiffres des images de ce guide sont des exemples. "
                     "Vos écrans affichent vos propres données.",
        "gif": "Télécharger l’animation (GIF)",
        "frame_alt": "{alt}, image {k} sur {n}",
        "cover_alt": "L’application {app}",
        "months": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
                   "novembre", "décembre"],
        "title": "{app} : {kind}",
    },
}
LANGUAGE_NAMES = {"en": "English", "fr": "Français"}

# Page geometry in mm: size, then top, bottom, inner and outer margins.
PAGES = {
    "A5": ((148, 210), (17, 19, 16, 14)),
    "A4": ((210, 297), (22, 24, 22, 20)),
    "letter": ((215.9, 279.4), (22, 24, 22, 20)),
}
TALL_SHARE = 0.575  # a full phone screen takes this share of the text block's height (100 mm on A5), beside the steps
WEB_PX_PER_CSS = 0.62  # a phone screenshot is shown at 62% of its real size in the web edition


# ---- colour ---------------------------------------------------------------------------------------

def _rgb(hex_colour: str):
    h = hex_colour.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _luminance(hex_colour: str) -> float:
    def channel(c):
        c /= 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = (channel(c) for c in _rgb(hex_colour))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a: str, b: str) -> float:
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def check_accent(hex_colour: str) -> float:
    """The accent's contrast against white: highlights drawn in it must stand out on a screenshot."""
    return contrast(hex_colour, "#FFFFFF")


def mix(a: str, b: str, share_of_a: float) -> str:
    ra, rb = _rgb(a), _rgb(b)
    return "#" + "".join(f"{round(x * share_of_a + y * (1 - share_of_a)):02X}" for x, y in zip(ra, rb))


# ---- context --------------------------------------------------------------------------------------

@dataclass
class Ctx:
    manual: dict
    dir: Path
    lang: str
    shots: dict
    edition: str = "pdf"
    page: str = ""  # the page being rendered, for error messages: "en/first-sum.md"
    copies: dict = field(default_factory=dict)  # web edition: source file -> name under media/

    @property
    def out(self) -> Path:
        return self.dir / "build"

    @property
    def html_dir(self) -> Path:
        return self.out / "web" / self.lang if self.edition == "web" else self.out / self.lang

    @property
    def strings(self) -> dict:
        return STRINGS.get(self.lang, STRINGS["en"])

    @property
    def app(self) -> str:
        app = self.manual["app"]
        return app if isinstance(app, str) else app.get(self.lang) or next(iter(app.values()))

    @property
    def brand(self) -> dict:
        return self.manual.get("brand") or {}

    @property
    def colours(self) -> dict:
        b = self.brand
        accent, ink, paper = b.get("accent", "#1D6B45"), b.get("ink", "#15211B"), b.get("paper", "#FFFFFF")
        on_accent = paper if contrast(paper, accent) >= contrast(ink, accent) else ink
        return {"accent": accent, "ink": ink, "paper": paper, "on-accent": on_accent,
                "muted": mix(ink, paper, 0.66), "rule": mix(ink, paper, 0.16), "tint": mix(accent, paper, 0.08)}

    @property
    def web_on(self) -> bool:
        return bool((self.manual.get("web") or {}).get("enabled"))

    @property
    def geometry(self):
        name = self.manual.get("page") or ("A5" if self.manual.get("audience") == "phone" else "A4")
        (width, height), (top, bottom, inner, outer) = PAGES[name]
        return {"name": name, "width": width, "height": height, "top": top, "bottom": bottom, "inner": inner,
                "outer": outer, "text_width": width - inner - outer, "text_height": height - top - bottom}

    @property
    def tall_mm(self) -> int:
        return round(self.geometry["text_height"] * TALL_SHARE)

    @property
    def mm_per_px(self) -> float:
        """One print scale for every picture, so a button is the same size in every screenshot."""
        device = self.shots.get("device") or {"width": 390, "height": 844}
        g = self.geometry
        return min(self.tall_mm / device["height"], g["text_width"] / device["width"])

    def src(self, path: Path) -> str:
        """The URL an HTML page uses for a captured file: relative in the PDF, copied in the web edition."""
        if self.edition == "web":
            # media/ is flat: name each file by its kind, so shot "reuse-1" and clip reuse's frame 1 stay apart
            kind = next((k for k, folder in (("shot", "shots"), ("clip", "clips"))
                         if path.is_relative_to(self.out / folder)), "brand")
            name = path.name if path.suffix != ".png" else path.with_suffix(".webp").name
            name = f"{kind}-{name}"
            self.copies[path] = name
            return f"media/{name}"
        return Path(os.path.relpath(path, self.html_dir)).as_posix()


# A language is a folder name in build/ and an HTML lang: a code like "fr" or "pt-BR", nothing else.
LANGUAGE_CODE = re.compile(r"[a-z]{2,3}(-[A-Za-z0-9]{2,8})*")
COLOUR = re.compile(r"#[0-9A-Fa-f]{6}")
PDF_BUDGET_MB = 10  # a book this light travels by email and messaging apps
BRAND_TYPES = {"logo": {".svg", ".png", ".jpg", ".jpeg", ".webp"}, "fonts": {".ttf", ".otf", ".woff", ".woff2"}}


def _language(lang) -> str:
    if not isinstance(lang, str) or not LANGUAGE_CODE.fullmatch(lang):
        raise BuildError(f'"{lang}" is not a language code like "fr" or "pt-BR"')
    return lang


def app_root(folder: Path) -> Path:
    """The app's repository: the nearest folder holding .git, from the manual's folder up; the manual's folder without one."""
    for candidate in (folder, *folder.parents):
        if (candidate / ".git").exists():
            return candidate
    return folder


def brand_files(manual: dict, folder: Path) -> list[Path]:
    """The logo and fonts manual.json names, resolved. Each must be a picture or a font file inside the app's
    repository: the PDF may read them and the web edition publishes them, so nothing else gets through."""
    brand = manual.get("brand") or {}
    root = app_root(folder).resolve()
    named = [("logo", brand["logo"])] if brand.get("logo") else []
    named += [("fonts", font) for font in brand.get("fonts") or []]
    files = []
    for key, value in named:
        path = (folder / str(value)).resolve()
        kinds = sorted(BRAND_TYPES[key])
        if path.suffix.lower() not in BRAND_TYPES[key]:
            raise BuildError(f'brand.{key}: {value} must be one of {", ".join(kinds)}')
        if not path.is_relative_to(root):
            raise BuildError(f"brand.{key}: {value} is outside the app's repository ({root})")
        if not path.is_file():
            raise BuildError(f"brand.{key}: no file at {value}")
        files.append(path)
    return files


def load_manual(manual_path) -> tuple[dict, Path, dict]:
    path = Path(manual_path).resolve()
    try:
        manual = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as e:
        raise BuildError(f"{path}: {e}") from e
    for lang in manual.get("languages") or []:
        _language(lang)
    for key in ("accent", "ink", "paper"):  # they go into a <style> as they are
        value = (manual.get("brand") or {}).get(key)
        if value is not None and not (isinstance(value, str) and COLOUR.fullmatch(value)):
            raise BuildError(f'brand.{key} must be a colour like "#C2410C"')
    shots_path = path.parent / "shots.json"
    shots = json.loads(shots_path.read_text(encoding="utf-8")) if shots_path.exists() else {}
    return manual, path.parent, shots


def context(manual_path, lang: str, edition: str = "pdf") -> Ctx:
    manual, folder, shots = load_manual(manual_path)
    return Ctx(manual=manual, dir=folder, lang=_language(lang), shots=shots, edition=edition)


# ---- pictures -------------------------------------------------------------------------------------

def _n(v) -> str:
    """A number as SVG wants it: 20, not 20.0."""
    return f"{v:.1f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def _capture(ctx: Ctx, kind: str, name: str, what: str) -> tuple[Path, dict]:
    png = ctx.out / kind / ctx.lang / f"{name}.png"
    meta = png.with_suffix(".json")
    if not png.exists() or not meta.exists():
        where = ctx.page or "the manual"
        raise BuildError(f'{where}: {what} has no picture at {png.relative_to(ctx.dir)}; run capture.mjs')
    return png, json.loads(meta.read_text(encoding="utf-8"))


def _width(ctx: Ctx, css_px: float) -> str:
    if ctx.edition == "web":
        return f"width: {round(css_px * WEB_PX_PER_CSS)}px"
    return f"width: {min(css_px * ctx.mm_per_px, ctx.geometry['text_width']):.1f}mm"


def _tall(shot_id: str, ctx: Ctx) -> bool:
    """A full phone screen, rather than a crop or a desk screen."""
    meta = _capture(ctx, "shots", shot_id, f'shot "{shot_id}"')[1]
    return meta["height"] / meta["width"] > 1.6


def _marks(ctx: Ctx, width: float, height: float, drawing: str) -> str:
    """The highlights drawn over a picture. On the web, an inline SVG hidden from screen readers. In the PDF, a
    background layer: WeasyPrint tags every <svg> as a figure that needs its own alt text, but writes a background
    as an artifact, so the picture under it is the one figure, with the one alt text."""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {_n(width)} {_n(height)}" '
           f'preserveAspectRatio="none">{drawing}</svg>')
    if ctx.edition == "web":
        return svg.replace("<svg ", '<svg class="marks" aria-hidden="true" ', 1)
    data = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f'<span class="marks" style="background-image: url(data:image/svg+xml;base64,{data})"></span>'


def shot_figure(shot_id: str, ctx: Ctx, alt: str = "") -> str:
    png, meta = _capture(ctx, "shots", shot_id, f'shot "{shot_id}"')
    w, h = meta["width"], meta["height"]
    c = ctx.colours
    marks = []
    for mark in meta.get("highlights", []):
        x, y, bw, bh = mark["x"], mark["y"], mark["w"], mark["h"]
        box = f'x="{_n(x)}" y="{_n(y)}" width="{_n(bw)}" height="{_n(bh)}" rx="6" fill="none"'
        # A paper halo under the accent line: the box reads on a dark key, a light key or a key in the accent.
        marks.append(f'<rect {box} stroke="{c["paper"]}" stroke-width="7" stroke-opacity="0.9"/>'
                     f'<rect {box} stroke="{c["accent"]}" stroke-width="3.5"/>')
        if mark.get("n") is not None:
            r = 13
            cx = min(max(x + bw, r + 3), w - r - 3)
            cy = min(max(y, r + 3), h - r - 3)
            marks.append(f'<circle cx="{_n(cx)}" cy="{_n(cy)}" r="{r}" fill="{c["accent"]}" '
                         f'stroke="{c["paper"]}" stroke-width="2.5"/>'
                         f'<text x="{_n(cx)}" y="{_n(cy + 5)}" fill="{c["on-accent"]}" font-family="Inter" '
                         f'font-weight="600" font-size="14.5" text-anchor="middle">{mark["n"]}</text>')
    tall = " tall" if _tall(shot_id, ctx) else ""
    return (f'<figure class="shot{tall}"><span class="frame" style="{_width(ctx, w)}">'
            f'<img src="{html.escape(ctx.src(png))}" alt="{html.escape(alt)}"/>'
            f'{_marks(ctx, w, h, "".join(marks))}</span></figure>')


def _qr(url: str, colour: str, title: str) -> str:
    import segno

    svg = segno.make(url, error="m").svg_inline(scale=1, border=0, dark=colour, light=None, omitsize=True,
                                                svgclass="qr", lineclass=None, title=title)
    return svg


def _short(url: str) -> str:
    return re.sub(r"^https?://", "", url)


def clip_block(clip_id: str, ctx: Ctx, edition: str, alt: str = "") -> str:
    folder = ctx.out / "clips" / ctx.lang
    summary = folder / f"{clip_id}.json"
    if not summary.exists():
        raise BuildError(f'{ctx.page or "the manual"}: clip "{clip_id}" has not been captured; run capture.mjs')
    if edition == "web":
        mp4, gif = folder / f"{clip_id}.mp4", folder / f"{clip_id}.gif"
        for f in (mp4, gif):
            if not f.exists():
                raise BuildError(f'{ctx.page}: clip "{clip_id}" has no {f.suffix[1:].upper()}; build without --no-clips')
        poster, meta = _capture(ctx, "clips", f"{clip_id}-1", f'clip "{clip_id}"')
        return (f'<figure class="clip" id="{html.escape(clip_id)}">'
                f'<video controls muted playsinline loop preload="metadata" poster="{html.escape(ctx.src(poster))}"'
                f' style="{_width(ctx, meta["width"])}" aria-label="{html.escape(alt)}">'
                f'<source src="{html.escape(ctx.src(mp4))}" type="video/mp4"/>'
                # The recording itself, for browsers built without H.264 (some Linux Chromium builds).
                f'<source src="{html.escape(ctx.src(folder / f"{clip_id}.webm"))}" type="video/webm"/></video>'
                f'<figcaption><a href="{html.escape(ctx.src(gif))}" download>{ctx.strings["gif"]}</a></figcaption>'
                f'</figure>')

    count = json.loads(summary.read_text(encoding="utf-8"))["frames"]
    gap_mm = 3
    frames = []
    for k in range(1, count + 1):
        png, meta = _capture(ctx, "clips", f"{clip_id}-{k}", f'clip "{clip_id}"')
        w, h = meta["width"], meta["height"]
        ring = ""
        if meta.get("tap"):
            t = meta["tap"]
            c = ctx.colours
            if t["w"] / t["h"] > 1.6:
                # A button wider than tall, like a labelled button or a list row: a pill around it, so the mark
                # never runs through its label.
                pad = 4
                shape, mark = "rect", (f'x="{_n(t["x"] - pad)}" y="{_n(t["y"] - pad)}" width="{_n(t["w"] + 2 * pad)}" '
                                       f'height="{_n(t["h"] + 2 * pad)}" rx="{_n(t["h"] / 2 + pad)}"')
            else:
                shape, mark = "circle", (f'cx="{_n(t["x"] + t["w"] / 2)}" cy="{_n(t["y"] + t["h"] / 2)}" '
                                         f'r="{_n(max(min(t["w"], t["h"]) / 2, 18) + 2)}"')
            ring = (f'<{shape} {mark} fill="{c["accent"]}" fill-opacity="0.16" stroke="{c["paper"]}" stroke-width="10"/>'
                    f'<{shape} class="tap" {mark} fill="none" stroke="{c["accent"]}" stroke-width="5"/>')
        label = ctx.strings["frame_alt"].format(alt=alt, k=k, n=count) if alt else ""
        frames.append(f'<li><span class="frame"><img src="{html.escape(ctx.src(png))}" alt="{html.escape(label)}"/>'
                      f'{_marks(ctx, w, h, ring)}</span></li>')
    # With a web edition, the QR code takes the last cell of the row, so the strip stays one short band.
    qr_mm = 20 if ctx.web_on else 0
    width_mm = (ctx.geometry["text_width"] - gap_mm * (count - 1) - (qr_mm + gap_mm if qr_mm else 0)) / count
    style = f"width: {min(width_mm, 46):.1f}mm"
    frames = [f.replace("<li>", f'<li style="{style}">', 1) for f in frames]
    # The row's width is set, not measured: WeasyPrint leaves the gaps out when it sizes a flex row in a flex row.
    row_mm = min(width_mm, 46) * count + gap_mm * (count - 1)
    row, link = f'<ol class="frames" style="width: {row_mm:.1f}mm">{"".join(frames)}</ol>', ""
    if ctx.web_on:
        url = f'{ctx.manual["web"]["base"]}{ctx.lang}/#{clip_id}'
        row += (f'<div class="qr-cell" style="width: {qr_mm}mm">{_qr(url, ctx.colours["ink"], ctx.strings["scan"])}'
                f'<p>{ctx.strings["scan"]}</p></div>')
        link = f'<p class="strip-link">{html.escape(_short(url))}</p>'
    return (f'<figure class="strip" id="clip-{html.escape(clip_id)}"><div class="strip-row">{row}</div>'
            f'{link}</figure>')


# ---- pages ----------------------------------------------------------------------------------------

ALERT = re.compile(r"^\[!([A-Za-z]+)\][ \t]*(.*)$")


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", re.sub(r"[*_`]", "", text)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")


def _md():
    from markdown_it import MarkdownIt
    from markdown_it.token import Token

    md = MarkdownIt("commonmark", {"html": False, "linkify": False, "typographer": False}).enable("table")

    def paragraph(tokens, i):
        return tokens[i].type == "paragraph_open" and i + 2 < len(tokens) and tokens[i + 1].type == "inline"

    def manual_rule(state):
        env = state.env
        tokens = state.tokens
        out = []
        seen_title = False
        intro_done = False
        i = 0
        while i < len(tokens):
            tok = tokens[i]
            # Headings sit one level under the chapter: "# Title" is an h2, "## Error" an h3. A page whose
            # title is its chapter's keeps "# Title" as the chapter heading (h1), and its "##" become h2.
            if tok.type in ("heading_open", "heading_close"):
                level = min(int(tok.tag[1]) + env.get("shift", 1), 6)
                tok.tag = f"h{level}"
                if tok.type == "heading_open":
                    text = tokens[i + 1].content
                    if not seen_title:
                        seen_title = True
                        tok.attrSet("class", "title chapter" if level == 1 else "title")
                    else:
                        tok.attrSet("id", f'{env["page_id"]}-{slug(text)}')
                        tok.attrSet("class", "sub")
            # The first paragraph after the title says when to do the job.
            if tok.type == "paragraph_open" and seen_title and not intro_done and tok.level == 0:
                intro_done = True
                tok.attrSet("class", "intro")
            if tok.type in ("bullet_list_open", "ordered_list_open"):
                intro_done = True
            # > [!IF] « message » and the GitHub alerts.
            if tok.type == "blockquote_open" and paragraph(tokens, i + 1):
                inline = tokens[i + 2]
                first, _, rest = inline.content.partition("\n")
                m = ALERT.match(first)
                if m:
                    kind = m.group(1).upper()
                    if kind != "IF" and kind not in STRINGS["en"]["alerts"]:
                        raise BuildError(f'{env["ctx"].page}: unknown alert [!{m.group(1)}]')
                    message = m.group(2).strip()
                    if kind != "IF" and message:
                        rest = f"{message}\n{rest}" if rest else message
                    tok.meta["alert"] = (kind, message)
                    depth = 0
                    for close in tokens[i:]:
                        depth += close.nesting if close.type.startswith("blockquote") else 0
                        if close.type == "blockquote_close" and depth == 0:
                            close.meta["alert"] = (kind, message)
                            break
                    inline.content = rest
                    inline.children = md.parseInline(rest, env)[0].children if rest else []
                    if not rest:
                        tokens[i + 1].hidden = tokens[i + 3].hidden = True
            # A paragraph that is only a picture: no <p> around the figure.
            if paragraph(tokens, i):
                kids = [c for c in tokens[i + 1].children or [] if not (c.type == "text" and not c.content.strip())
                        and c.type != "softbreak"]
                if kids and all(c.type == "image" for c in kids):
                    tok.hidden = tokens[i + 2].hidden = True
            # "→ what happens" after a step: its own paragraph, in the result style.
            if paragraph(tokens, i):
                inline = tokens[i + 1]
                kids = inline.children or []
                cut = next((j for j, c in enumerate(kids) if c.type == "softbreak" and j + 1 < len(kids)
                            and kids[j + 1].type == "text" and kids[j + 1].content.lstrip().startswith("→")), None)
                starts = kids and kids[0].type == "text" and kids[0].content.lstrip().startswith("→")
                if starts:
                    kids[0].content = kids[0].content.lstrip()[1:].lstrip()
                    tok.attrSet("class", "result")
                    tok.hidden = tokens[i + 2].hidden = False
                elif cut is not None:
                    tail = kids[cut + 1:]
                    tail[0].content = tail[0].content.lstrip()[1:].lstrip()
                    inline.children = kids[:cut]
                    close = tokens[i + 2]
                    out.extend([tok, inline, close])
                    p_open = Token("paragraph_open", "p", 1, block=True, level=tok.level)
                    p_open.attrSet("class", "result")
                    out.extend([p_open, Token("inline", "", 0, children=tail, block=True, level=tok.level + 1),
                                Token("paragraph_close", "p", -1, block=True, level=tok.level)])
                    i += 3
                    continue
            out.append(tok)
            i += 1
        state.tokens = out

    md.core.ruler.push("manual", manual_rule)

    def beside_rule(state):
        """On paper, a full phone screen stands beside its steps from the first one: its numbered badge says
        which step it shows, and the job keeps to one page. The web edition keeps the author's order."""
        ctx = state.env["ctx"]
        if ctx.edition != "pdf":
            return
        toks = state.tokens

        def tall_picture(k):
            if not (k + 2 < len(toks) and toks[k].type == "paragraph_open" and toks[k].hidden):
                return False
            images = [c for c in toks[k + 1].children or [] if c.type == "image"]
            kind, _, ref = (images[0].attrGet("src") or "").partition(":") if len(images) == 1 else ("", "", "")
            return kind == "shot" and bool(ref) and _tall(ref, ctx)

        i = 0
        while i < len(toks):
            if toks[i].type == "ordered_list_open" and toks[i].level == 0:
                close = next(j for j in range(i + 1, len(toks))
                             if toks[j].type == "ordered_list_close" and toks[j].level == 0)
                k = next((j for j in [*range(i + 1, close), close + 1] if tall_picture(j)), None)
                if k is not None:
                    picture = toks[k:k + 3]
                    del toks[k:k + 3]
                    toks[i:i] = picture
                    i += 3
            i += 1

    md.core.ruler.push("beside", beside_rule)

    def image(self, tokens, idx, options, env):
        tok = tokens[idx]
        src = unquote(tok.attrGet("src") or "")
        alt = self.renderInlineAsText(tok.children or [], options, env)
        ctx = env["ctx"]
        kind, _, ref = src.partition(":")
        if kind == "shot" and ref:
            return shot_figure(ref, ctx, alt)
        if kind == "clip" and ref:
            return clip_block(ref, ctx, ctx.edition, alt)
        raise BuildError(f'{ctx.page}: picture "{src}" is not a shot:<id> or clip:<id>; '
                         "every picture comes from shots.json so it can be taken again")

    def ordered_list_open(self, tokens, idx, options, env):
        tok = tokens[idx]
        env.setdefault("lists", []).append(int(tok.attrGet("start") or 1))
        if tok.level == 0:
            tok.attrs = {"class": "steps", **{k: v for k, v in tok.attrs.items() if k != "class"}}
        return self.renderToken(tokens, idx, options, env)

    def bullet_list_open(self, tokens, idx, options, env):
        env.setdefault("lists", []).append(None)
        return self.renderToken(tokens, idx, options, env)

    def list_close(self, tokens, idx, options, env):
        env["lists"].pop()
        return self.renderToken(tokens, idx, options, env)

    def list_item_open(self, tokens, idx, options, env):
        lists = env.get("lists") or [None]
        if lists[-1] is None:
            return self.renderToken(tokens, idx, options, env)
        n = lists[-1]
        lists[-1] += 1
        return f'<li><span class="n" aria-hidden="true">{n}</span>'

    def blockquote(self, tokens, idx, options, env):
        tok = tokens[idx]
        alert = tok.meta.get("alert") if tok.meta else None
        if not alert:
            return self.renderToken(tokens, idx, options, env)
        if tok.nesting == -1:
            return "</aside>\n"
        kind, message = alert
        words = env["ctx"].strings
        if kind == "IF":
            return (f'<aside class="fix"><p class="fix-when"><span>{words["if_you_see"]}</span> '
                    f'<strong>{md.renderInline(message, env)}</strong></p>\n')
        return f'<aside class="note note-{kind.lower()}"><p class="note-label">{words["alerts"][kind]}</p>\n'

    def strong_open(self, tokens, idx, options, env):
        # A label of one or two signs (+, =, ⌫, AC) is a key: drawn as a key cap, it never reads as punctuation.
        inner = tokens[idx + 1] if idx + 2 < len(tokens) else None
        if (inner is not None and inner.type == "text" and tokens[idx + 2].type == "strong_close"
                and 0 < len(inner.content.strip()) <= 2):
            return '<strong class="key">'
        return "<strong>"

    md.add_render_rule("strong_open", strong_open)
    md.add_render_rule("image", image)
    md.add_render_rule("ordered_list_open", ordered_list_open)
    md.add_render_rule("bullet_list_open", bullet_list_open)
    md.add_render_rule("ordered_list_close", list_close)
    md.add_render_rule("bullet_list_close", list_close)
    md.add_render_rule("list_item_open", list_item_open)
    md.add_render_rule("blockquote_open", blockquote)
    md.add_render_rule("blockquote_close", blockquote)
    return md


def render_page(markdown: str, ctx: Ctx, *, is_chapter: bool = False) -> str:
    """One page of the manual as HTML. Raw HTML in the Markdown is escaped, never rendered.
    is_chapter: the page's title is its chapter's, so it is the chapter heading itself."""
    page_id = Path(ctx.page).stem if ctx.page else "page"
    return _md().render(markdown, {"ctx": ctx, "page_id": page_id, "shift": 0 if is_chapter else 1})


def _same(a: str, b: str) -> bool:
    return " ".join(a.split()).casefold() == " ".join(b.split()).casefold()


def page_title(markdown: str) -> str:
    m = re.search(r"^#\s+(.+?)\s*#*\s*$", markdown, re.M)
    return re.sub(r"[*_`]", "", m.group(1)) if m else ""


def page_subheads(markdown: str) -> list[str]:
    return [h.strip() for h in re.findall(r"^##\s+(.+?)\s*#*\s*$", markdown, re.M)]


# ---- the book -------------------------------------------------------------------------------------

def _pages(ctx: Ctx):
    """(chapter, page id, markdown) in reading order; a missing page stops the build."""
    for chapter in ctx.manual["chapters"]:
        for page_id in chapter["pages"]:
            path = ctx.dir / ctx.lang / f"{page_id}.md"
            if not path.exists():
                raise BuildError(f"{ctx.lang}/{page_id}.md: page file is missing")
            yield chapter, page_id, path.read_text(encoding="utf-8")


def _date(ctx: Ctx) -> str:
    epoch = os.environ.get("SOURCE_DATE_EPOCH")
    day = dt.datetime.fromtimestamp(int(epoch), dt.timezone.utc).date() if epoch else dt.date.today()
    return f'{ctx.strings["months"][day.month - 1]} {day.year}'


def _font_faces(ctx: Ctx) -> str:
    """The client's own fonts, when manual.json names some: one family, weights read from the file names."""
    faces = []
    for font in ctx.brand.get("fonts") or []:
        path = (ctx.dir / font).resolve()
        name = path.stem.lower()
        weight = 700 if "bold" in name and "semi" not in name else 600 if "semi" in name else 500 if "medium" in name else 400
        style = "italic" if "italic" in name else "normal"
        faces.append(f'@font-face {{ font-family: "Brand"; src: url("{ctx.src(path)}"); '
                     f"font-weight: {weight}; font-style: {style}; }}")
    return "\n".join(faces)


def _css_string(text: str) -> str:
    """Text as a CSS string inside a <style> element: quotes, backslashes and "<" escaped."""
    escaped = text.replace("\\", "\\\\").replace('"', '\\"').replace("<", "\\3c ").replace("\n", "\\a ")
    return f'"{escaped}"'


def page_css(ctx: Ctx) -> str:
    """The brand's colours and the page geometry, written after manual.css."""
    c = ctx.colours
    g = ctx.geometry
    font = '"Brand", "Inter", sans-serif' if ctx.brand.get("fonts") else '"Inter", sans-serif'
    variables = "\n".join(f"  --{k}: {v};" for k, v in c.items())
    css = f"""{_font_faces(ctx)}
:root {{
{variables}
  --font: {font};
}}
"""
    if ctx.edition == "web":
        return css
    css += f".shot.tall img {{ max-height: {ctx.tall_mm}mm; }}\n"
    folio = f'font: 500 7.5pt {font}; color: {c["muted"]};'
    return css + f"""@page {{
  size: {g["name"]};
  margin: {g["top"]}mm {g["outer"]}mm {g["bottom"]}mm {g["inner"]}mm;
  @top-left {{ content: string(chapter, first-except); {folio} vertical-align: bottom; padding-bottom: 5mm; }}
  @top-right {{ content: {_css_string(ctx.app)}; {folio} vertical-align: bottom; padding-bottom: 5mm; }}
}}
@page :left {{ margin-left: {g["outer"]}mm; margin-right: {g["inner"]}mm;
  @bottom-left {{ content: counter(page); {folio} font-variant-numeric: tabular-nums; }} }}
@page :right {{ @bottom-right {{ content: counter(page); {folio} font-variant-numeric: tabular-nums; }} }}
@page cover {{ margin: 0; background: {c["accent"]};
  @top-left {{ content: none; }} @top-right {{ content: none; }} @bottom-left {{ content: none; }} @bottom-right {{ content: none; }} }}
@page plain {{ @top-left {{ content: none; }} @top-right {{ content: none; }} }}
@page back {{ @top-left {{ content: none; }} @top-right {{ content: none; }}
  @bottom-left {{ content: none; }} @bottom-right {{ content: none; }} }}
.cover {{ width: {g["width"]}mm; height: {g["height"]}mm; }}
.back {{ height: {g["text_height"] - 2}mm; }}
"""


def _cover(ctx: Ctx) -> str:
    s = ctx.strings
    logo = ""
    if ctx.brand.get("logo"):
        logo = f'<img class="cover-logo" src="{html.escape(ctx.src((ctx.dir / ctx.brand["logo"]).resolve()))}" alt="{html.escape(ctx.manual["client"])}"/>'
    shot = ""
    if ctx.manual.get("cover_shot"):
        png, meta = _capture(ctx, "shots", ctx.manual["cover_shot"], f'cover_shot "{ctx.manual["cover_shot"]}"')
        device = "phone" if meta["height"] / meta["width"] > 1.3 else "desk"
        alt = s["cover_alt"].format(app=ctx.app)
        shot = f'<div class="device {device}"><img src="{html.escape(ctx.src(png))}" alt="{html.escape(alt)}"/></div>'
    return f"""<section class="cover">
  <header class="cover-top">{logo}<p class="cover-client">{html.escape(ctx.manual["client"])}</p></header>
  <div class="cover-title"><p class="cover-app">{html.escape(ctx.app)}</p><p class="cover-kind">{s["user_manual"]}</p>
  <p class="cover-date">{_date(ctx)}</p></div>
  {shot}
</section>"""


def _contents(ctx: Ctx, pages) -> str:
    rows = []
    current = None
    for chapter, page_id, markdown in pages:
        title = page_title(markdown)
        chapter_title = chapter["title"].get(ctx.lang, "")
        merged = len(chapter["pages"]) == 1 and _same(title, chapter_title)
        if chapter["id"] != current:
            current = chapter["id"]
            if merged:
                rows.append(f'<li class="toc-chapter toc-page"><a href="#p-{page_id}">{html.escape(chapter_title)}</a></li>')
            else:
                rows.append(f'<li class="toc-chapter">{html.escape(chapter_title)}</li>')
        if not merged:
            rows.append(f'<li class="toc-page"><a href="#p-{page_id}">{html.escape(title)}</a></li>')
        if chapter.get("kind") == "trouble":
            for sub in page_subheads(markdown):
                rows.append(f'<li class="toc-sub"><a href="#{page_id}-{slug(sub)}">'
                            f'{html.escape(re.sub(r"[*_`]", "", sub))}</a></li>')
    return (f'<section class="contents"><h1 class="contents-title">{ctx.strings["contents"]}</h1>'
            f'<ol class="toc">{"".join(rows)}</ol></section>')


def _back(ctx: Ctx) -> str:
    s = ctx.strings
    qr = ""
    if ctx.web_on:
        url = f'{ctx.manual["web"]["base"]}{ctx.lang}/'
        qr = (f'<div class="qr-row">{_qr(url, ctx.colours["ink"], s["on_your_phone"])}'
              f'<p>{s["on_your_phone"]}<br/><span class="link">{html.escape(_short(url))}</span></p></div>')
    app = f'{ctx.app} {ctx.manual["version"]}' if ctx.manual.get("version") else ctx.app
    return f"""<section class="back">
  {qr}
  <p class="demo-note">{s["demo_note"]}</p>
  <p class="colophon">{html.escape(app)}, {s["user_manual"][0].lower() + s["user_manual"][1:]}<br/>
  {html.escape(ctx.manual["client"])}, {_date(ctx)}</p>
</section>"""


def _chapters(ctx: Ctx, pages) -> str:
    sections = []
    current = None
    for chapter, page_id, markdown in pages:
        ctx.page = f"{ctx.lang}/{page_id}.md"
        kind = chapter.get("kind", "job")
        chapter_title = chapter["title"].get(ctx.lang, "")
        merged = len(chapter["pages"]) == 1 and _same(page_title(markdown), chapter_title)
        opener = ""
        if chapter["id"] != current:
            current = chapter["id"]
            if not merged:
                opener = f'<h1 class="chapter" id="c-{chapter["id"]}">{html.escape(chapter_title)}</h1>'
        body = render_page(markdown, ctx, is_chapter=merged)
        sections.append(f'<section class="page {kind}" id="p-{page_id}">{opener}{body}</section>')
    ctx.page = ""
    return "\n".join(sections)


def _head(ctx: Ctx, css_href: str) -> str:
    title = ctx.strings["title"].format(app=ctx.app, kind=ctx.strings["user_manual"])
    return f"""<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{html.escape(title)}</title>
<meta name="author" content="{html.escape(ctx.manual["client"])}"/>
<meta name="description" content="{html.escape(title)}"/>
<link rel="stylesheet" href="{html.escape(css_href)}"/>
<style>{page_css(ctx)}</style>
</head>"""


def book_html(ctx: Ctx) -> str:
    """The whole PDF edition as one HTML document."""
    pages = list(_pages(ctx))
    css = Path(os.path.relpath(ASSETS / "manual.css", ctx.html_dir)).as_posix()
    return (f'<!DOCTYPE html>\n<html lang="{ctx.lang}">\n{_head(ctx, css)}\n<body class="book">\n'
            f"{_cover(ctx)}\n{_contents(ctx, pages)}\n{_chapters(ctx, pages)}\n{_back(ctx)}\n</body>\n</html>\n")


def web_html(ctx: Ctx) -> str:
    """The web edition of one language: one page, read on a phone, with the clips as videos."""
    pages = list(_pages(ctx))
    s = ctx.strings
    others = [lang for lang in ctx.manual["languages"] if lang != ctx.lang]
    langs = "".join(f'<a href="../{lang}/" hreflang="{lang}" lang="{lang}">{LANGUAGE_NAMES.get(lang, lang)}</a>'
                    for lang in others)
    toc = _contents(ctx, pages).replace('<section class="contents">', '<nav class="contents">').replace("</section>", "</nav>")
    play = '<script src="../assets/web.js" defer></script>'  # plays the clip a QR code opened, motion allowing
    return (f'<!DOCTYPE html>\n<html lang="{ctx.lang}">\n{_head(ctx, "../assets/manual.css")}\n<body class="web">\n'
            f'<header class="masthead"><p class="masthead-app">{html.escape(ctx.app)}</p>'
            f'<p class="masthead-kind">{s["user_manual"]}</p>'
            f'{f"<nav class=langs>{langs}</nav>" if langs else ""}</header>\n'
            f"{toc}\n<main>\n{_chapters(ctx, pages)}\n</main>\n"
            f'<footer class="colophon"><p>{s["demo_note"]}</p></footer>\n{play}\n</body>\n</html>\n')


# ---- output ---------------------------------------------------------------------------------------

def _allowed(url: str, roots) -> bool:
    parsed = urlparse(url)
    if parsed.scheme == "data":
        return True
    if parsed.scheme == "file":
        path = Path(unquote(parsed.path)).resolve()
        return any(path.is_relative_to(root) for root in roots)
    return False


def safe_fetcher(roots):
    """A WeasyPrint fetcher that reads only files under the given folders, and data: URIs."""
    roots = [Path(r).resolve() for r in roots]
    try:
        from weasyprint.urls import URLFetcher  # WeasyPrint 70+

        class ManualFetcher(URLFetcher):
            def fetch(self, url, headers=None):
                if not _allowed(url, roots):
                    raise ValueError(f"outside the manual: {url}")
                return super().fetch(url, headers)

        return ManualFetcher(allowed_protocols=["file", "data"])
    except ImportError:
        from weasyprint import default_url_fetcher

        def fetch(url, *args, **kwargs):
            if not _allowed(url, roots):
                raise ValueError(f"outside the manual: {url}")
            return default_url_fetcher(url, *args, **kwargs)

        return fetch


def write_pdf(html_path: Path, pdf_path: Path, roots) -> None:
    from weasyprint import HTML

    doc = HTML(filename=str(html_path), base_url=str(html_path.parent) + "/", url_fetcher=safe_fetcher(roots))
    if pdf_ua_supported():
        doc.write_pdf(str(pdf_path), pdf_variant="pdf/ua-1")
    else:  # an older WeasyPrint: an untagged PDF beats none
        print("warning: this WeasyPrint cannot write PDF/UA; writing an untagged PDF. "
              "Run setup.sh for a WeasyPrint that tags it.", file=sys.stderr)
        doc.write_pdf(str(pdf_path))


def pdf_ua_supported() -> bool:
    try:
        from weasyprint.pdf import VARIANTS
    except ImportError:
        return False
    return "pdf/ua-1" in VARIANTS


def cited_clips(pages) -> list[str]:
    """The clips the pages show: ![alt](clip:<id>), with or without a title after the id."""
    return sorted({m for md in pages for m in re.findall(r"\]\(clip:([^)\s]+)", md)})


def encode_clips(ctx: Ctx, clip_ids) -> None:
    """GIF and MP4 for each clip, through encode.mjs, when the recording is newer than them."""
    for clip_id in clip_ids:
        webm = ctx.out / "clips" / ctx.lang / f"{clip_id}.webm"
        if not webm.exists():
            continue
        made = [webm.with_suffix(".gif"), webm.with_suffix(".mp4")]
        if all(f.exists() and f.stat().st_mtime >= webm.stat().st_mtime for f in made):
            continue
        try:
            r = subprocess.run(["node", str(SCRIPTS / "encode.mjs"), str(webm)], capture_output=True, text=True)
        except FileNotFoundError as e:
            raise BuildError("node is required to encode clips; install it or build with --no-clips") from e
        if r.returncode:
            raise BuildError(r.stderr.strip() or f"encode.mjs failed on {webm}")


def _copy_web_media(ctx: Ctx, media: Path) -> None:
    from PIL import Image

    media.mkdir(parents=True, exist_ok=True)
    for source, name in ctx.copies.items():
        dest = media / name
        if dest.exists() and dest.stat().st_mtime >= source.stat().st_mtime:
            continue
        if source.suffix == ".png":
            with Image.open(source) as im:
                width = min(im.width, 900)  # sharp on a phone at 62% size, a fraction of the PNG's weight
                im.convert("RGB").resize((width, round(im.height * width / im.width)), Image.LANCZOS).save(
                    dest, "WEBP", quality=82, method=6)
        else:
            shutil.copy2(source, dest)
    kept = set(ctx.copies.values())
    for old in media.iterdir():  # a picture no page shows any more is not published
        if old.is_file() and old.name not in kept:
            old.unlink()


def _web_root(out: Path, languages) -> None:
    languages = [lang for lang in languages if (out / lang / "index.html").exists()]
    links = "".join(f'<li><a href="{lang}/" hreflang="{lang}" lang="{lang}">{LANGUAGE_NAMES.get(lang, lang)}</a></li>'
                    for lang in languages)
    refresh = f'<meta http-equiv="refresh" content="0; url={languages[0]}/"/>' if len(languages) == 1 else ""
    (out / "index.html").write_text(
        f'<!DOCTYPE html>\n<html lang="{languages[0]}"><head><meta charset="utf-8"/>{refresh}'
        f'<meta name="viewport" content="width=device-width, initial-scale=1"/>'
        f'<link rel="stylesheet" href="assets/manual.css"/></head>'
        f'<body class="web"><ul class="langs-root">{links}</ul></body></html>\n', encoding="utf-8")


def build(manual_path, lang: str, *, pdf: bool = True, web=None, clips: bool = True) -> dict:
    """Builds one language. Returns the paths it wrote: html, pdf, web."""
    ctx = context(manual_path, lang)
    brand = brand_files(ctx.manual, ctx.dir)
    accent = ctx.colours["accent"]
    if check_accent(accent) < 3:
        raise BuildError(f"brand.accent {accent} has a contrast of {check_accent(accent):.2f}:1 with white; "
                         "highlights need 3:1 or more, so pick a darker accent")
    web = ctx.web_on if web is None else web
    if not ctx.web_on:  # the manual has no web edition: publish nothing left from when it had one
        shutil.rmtree(ctx.out / "web", ignore_errors=True)
    pages = list(_pages(ctx))
    if clips:
        encode_clips(ctx, cited_clips(md for _, _, md in pages))

    written = {}
    ctx.html_dir.mkdir(parents=True, exist_ok=True)
    book = ctx.html_dir / "manual.html"
    book.write_text(book_html(ctx), encoding="utf-8")
    written["html"] = str(book)
    if pdf:
        name = slug(ctx.app) or "app"
        target = ctx.html_dir / f"{name}-manual-{lang}.pdf"
        write_pdf(book, target, [ctx.dir, ASSETS, *brand])
        for old in ctx.html_dir.glob(f"*-manual-{lang}.pdf"):  # the book from before the app was renamed
            if old != target:
                old.unlink()
        mb = target.stat().st_size / 1e6
        if mb > PDF_BUDGET_MB:
            raise BuildError(f"{target.name} is {mb:.1f} MB, over the {PDF_BUDGET_MB} MB a book may weigh to travel by email "
                             "and messaging apps; crop the big pictures to the part each step is about")
        written["pdf"] = str(target)

    if web:
        wctx = context(manual_path, lang, edition="web")
        page = web_html(wctx)
        wctx.html_dir.mkdir(parents=True, exist_ok=True)
        (wctx.html_dir / "index.html").write_text(page, encoding="utf-8")
        _copy_web_media(wctx, wctx.html_dir / "media")
        assets = ctx.out / "web" / "assets"
        assets.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ASSETS / "manual.css", assets / "manual.css")
        shutil.copy2(ASSETS / "web.js", assets / "web.js")
        shutil.copytree(ASSETS / "fonts", assets / "fonts", dirs_exist_ok=True)
        _web_root(ctx.out / "web", ctx.manual["languages"])
        written["web"] = str(wctx.html_dir / "index.html")
    return written


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Build a user manual: PDF and web edition.")
    parser.add_argument("manual")
    parser.add_argument("--lang", help="one language; all of manual.json's languages when left out")
    parser.add_argument("--no-pdf", action="store_true")
    parser.add_argument("--no-web", action="store_true")
    parser.add_argument("--no-clips", action="store_true", help="do not encode clips (GIF, MP4)")
    args = parser.parse_args(argv)
    try:
        manual, _, _ = load_manual(args.manual)
        for lang in [args.lang] if args.lang else manual["languages"]:
            out = build(args.manual, lang, pdf=not args.no_pdf, web=False if args.no_web else None,
                        clips=not args.no_clips)
            for kind, path in out.items():
                print(f"{lang}  {kind:4}  {path}")
    except BuildError as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
