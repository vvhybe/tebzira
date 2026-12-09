"""Tests for skills/user-manual/scripts/build.py.

Run with the skill's own Python: ~/.cache/user-manual/venv/bin/python -m unittest tests/test_user_manual_build.py -v
Skipped when markdown-it-py or segno is missing; the PDF tests also need WeasyPrint and pypdfium2.
"""
import importlib.util
import json
import re
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "skills" / "user-manual" / "scripts"
ASSETS = ROOT / "skills" / "user-manual" / "assets"


def has(*modules):
    return all(importlib.util.find_spec(m) is not None for m in modules)


HAS_DEPS = has("markdown_it", "segno", "PIL")
HAS_PDF = HAS_DEPS and has("weasyprint", "pypdfium2")
if HAS_DEPS:
    sys.path.insert(0, str(SCRIPTS))
    import build  # noqa: E402

PAGE = """# Add two numbers

Use this when a sale has two items.

1. Tap **1**.
   → The display shows 1.
2. Tap **Equals**.

![The keypad, Equals marked](shot:first-sum-1)

![Adding up](clip:reuse)
"""


def png(path, width, height, colour=(240, 240, 240)):
    from PIL import Image

    path.parent.mkdir(parents=True, exist_ok=True)
    Image.new("RGB", (width, height), colour).save(path)


def drawn(html_text):
    """The highlights a figure draws, as SVG text: inline on the web, a background layer in the PDF."""
    import base64

    layers = [base64.b64decode(b).decode() for b in re.findall(r"data:image/svg\+xml;base64,([A-Za-z0-9+/=]+)", html_text)]
    return html_text + "".join(layers)


def make_manual(tmp: Path, *, web=True, audience="phone", accent="#1D6B45", page=PAGE):
    manual = {
        "app": {"en": "Calculator", "fr": "Calculatrice"}, "client": "Demo", "languages": ["en"],
        "audience": audience, "page": None, "messages": {"en": "en.json"}, "app_url": "http://127.0.0.1:4173/",
        "serve": None, "brand": {"accent": accent, "ink": "#15211B", "paper": "#FFFFFF", "logo": None, "fonts": []},
        "web": {"enabled": web, "base": "https://example.com/manual/"} if web else {"enabled": False},
        "cover_shot": "first-sum-1",
        "chapters": [{"id": "start", "title": {"en": "First steps"}, "pages": ["first-sum"]}],
        "terms": [],
    }
    (tmp / "manual.json").write_text(json.dumps(manual))
    (tmp / "shots.json").write_text(json.dumps({
        "device": {"width": 390, "height": 844, "scale": 1, "mobile": True},
        "shots": [{"id": "first-sum-1", "route": "", "actions": []}, {"id": "keys", "route": "", "actions": []}],
        "clips": [{"id": "reuse", "route": "", "actions": []}],
    }))
    (tmp / "en").mkdir()
    (tmp / "en" / "first-sum.md").write_text(page)
    shots = tmp / "build" / "shots" / "en"
    png(shots / "first-sum-1.png", 390, 844)
    (shots / "first-sum-1.json").write_text(json.dumps(
        {"width": 390, "height": 844, "scale": 1, "highlights": [{"n": 1, "x": 20, "y": 40, "w": 100, "h": 50}], "masks": []}))
    png(shots / "keys.png", 374, 420)
    (shots / "keys.json").write_text(json.dumps({"width": 374, "height": 420, "scale": 1, "highlights": [], "masks": []}))
    clips = tmp / "build" / "clips" / "en"
    for k in (1, 2, 3):
        png(clips / f"reuse-{k}.png", 390, 844)
        tap = {"x": 300, "y": 700, "w": 80, "h": 60} if k < 3 else None
        (clips / f"reuse-{k}.json").write_text(json.dumps({"width": 390, "height": 844, "scale": 1, "tap": tap}))
    (clips / "reuse.json").write_text(json.dumps({"frames": 3, "duration_ms": 6000, "video": "reuse.webm"}))
    for name in ("reuse.webm", "reuse.gif", "reuse.mp4"):
        (clips / name).write_bytes(b"x")
    return tmp / "manual.json"


class StylesheetTests(unittest.TestCase):
    def test_the_web_edition_never_caps_a_pictures_height(self):
        """Each picture's frame carries its width; a height cap that reaches the web edition squashes the picture."""
        css = re.sub(r"/\*.*?\*/", "", (ASSETS / "manual.css").read_text(), flags=re.S)
        capped = []
        for selectors, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
            declarations = dict(d.split(":", 1) for d in body.split(";") if ":" in d)
            heights = [v.strip() for k, v in declarations.items() if k.strip() in ("height", "max-height")]
            if not any(v != "auto" for v in heights):
                continue
            capped += [s.strip() for s in selectors.split(",") if "img" in s and not s.strip().startswith(".book ")]
        self.assertEqual(capped, [], "only the print edition may cap a picture's height")


@unittest.skipUnless(HAS_DEPS, "markdown-it-py, segno and Pillow: run skills/user-manual/scripts/setup.sh")
class RenderTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.manual = make_manual(self.tmp)
        self.ctx = build.context(self.manual, "en")
        self.ctx.page = "en/first-sum.md"

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_result_line_becomes_p_result(self):
        out = build.render_page("# Add two numbers\n\nFor a sale.\n\n1. Tap **1**.\n   → The display shows 1.\n", self.ctx)
        self.assertIn('<p class="result">The display shows 1.</p>', out)
        self.assertNotIn("→", out)
        loose = build.render_page("# Add two numbers\n\nFor a sale.\n\n1. Tap **1**.\n\n   → It shows 1.\n\n2. Tap **2**.\n", self.ctx)
        self.assertIn('<p class="result">It shows 1.</p>', loose)

    def test_steps_carry_their_numbers(self):
        out = build.render_page("# Add two numbers\n\nFor a sale.\n\n3. Tap **1**.\n4. Tap **2**.\n", self.ctx)
        self.assertIn('<ol class="steps" start="3">', out)
        self.assertIn('<span class="n" aria-hidden="true">4</span>', out)

    def test_if_alert_becomes_aside_fix_with_the_message(self):
        out = build.render_page('# Fix it\n\n> [!IF] "Cannot divide by zero"\n> Tap **AC** and start again.\n', self.ctx)
        self.assertIn('<aside class="fix">', out)
        self.assertIn("If you see", out)
        self.assertIn("Cannot divide by zero", out)
        self.assertIn('<strong class="key">AC</strong>', out)
        self.assertNotIn("[!IF]", out)

    def test_other_alerts_become_notes(self):
        out = build.render_page("# Fix it\n\n> [!TIP]\n> Keep the receipt.\n", self.ctx)
        self.assertIn('<aside class="note note-tip">', out)
        self.assertIn("Keep the receipt.", out)

    def test_a_label_of_one_or_two_signs_reads_as_a_key(self):
        out = build.render_page("# Add two numbers\n\nWhen a sale has two items.\n\n1. Touch **+**, **AC**, then **History**.\n", self.ctx)
        self.assertIn('<strong class="key">+</strong>', out)
        self.assertIn('<strong class="key">AC</strong>', out)
        self.assertIn("<strong>History</strong>", out)
        css = (SCRIPTS.parent / "assets" / "manual.css").read_text()
        self.assertRegex(css, r"strong\.key\s*\{[^}]*white-space:\s*nowrap")

    def test_script_tag_in_markdown_is_escaped(self):
        out = build.render_page("# Add two numbers\n\nHello <script>alert(1)</script> <img src=x onerror=alert(1)>\n", self.ctx)
        self.assertNotIn("<script", out)
        self.assertNotIn("<img src=x", out)
        self.assertIn("&lt;script&gt;", out)

    def test_page_headings_sit_under_the_chapter(self):
        out = build.render_page("# Fix it\n\n## Cannot divide by zero\n\nTap **AC**.\n", self.ctx)
        self.assertIn('<h2 class="title">', out)
        self.assertRegex(out, r'<h3 id="first-sum-cannot-divide-by-zero" class="sub">')
        own = build.render_page("# Fix it\n\n## Cannot divide by zero\n", self.ctx, is_chapter=True)
        self.assertIn('<h1 class="title chapter">', own)
        self.assertIn('<h2 id="first-sum-cannot-divide-by-zero" class="sub">', own)

    def test_shot_figure_draws_its_highlight_at_the_captured_box(self):
        out = drawn(build.shot_figure("first-sum-1", self.ctx))
        self.assertIn('viewBox="0 0 390 844"', out)
        self.assertIn('<rect x="20" y="40" width="100" height="50"', out)
        self.assertIn("<circle", out)
        self.assertIn(">1</text>", out)

    def test_tall_phone_shot_gets_class_tall(self):
        self.assertIn('class="shot tall"', build.shot_figure("first-sum-1", self.ctx))
        self.assertIn('class="shot"', build.shot_figure("keys", self.ctx))
        self.assertIn(".shot.tall img { max-height: 100mm; }", build.page_css(self.ctx), "the print edition caps it")
        self.ctx.edition = "web"
        self.assertNotIn("max-height", build.page_css(self.ctx), "the web edition sizes it by its width alone")

    def test_a_full_screen_prints_beside_the_steps(self):
        css = (SCRIPTS.parent / "assets" / "manual.css").read_text()
        self.assertRegex(css, r"\.book \.shot\.tall\s*\{[^}]*float:\s*right")
        self.assertRegex(css, r"\.book aside\.note\s*\{[^}]*display:\s*flow-root", "a boxed note never runs under a picture")
        self.assertRegex(css, r"\.book \.page > :last-child\s*\{[^}]*margin-bottom:\s*0",
                         "the last block of a job keeps no margin that could push it onto a page of its own")

    def test_print_starts_a_full_screen_at_the_top_of_its_steps(self):
        page = ("# Add two numbers\n\nUse this when a sale has two items.\n\n1. Tap **1**.\n2. Tap **Equals**.\n\n"
                "   ![The keypad, Equals marked](shot:first-sum-1)\n\n3. Read the total.\n\n> [!TIP]\n> Done.\n")
        out = build.render_page(page, self.ctx)
        self.assertLess(out.index('class="shot tall"'), out.index('<ol class="steps">'), "beside the steps from step 1")
        self.assertEqual(out.count('class="shot tall"'), 1)
        after = page.replace("\n\n   ![The keypad, Equals marked](shot:first-sum-1)", "").replace(
            "\n\n> [!TIP]", "\n\n![The keypad, Equals marked](shot:first-sum-1)\n\n> [!TIP]")
        out = build.render_page(after, self.ctx)
        self.assertLess(out.index('class="shot tall"'), out.index('<ol class="steps">'), "a picture right after the steps")
        cropped = page.replace("shot:first-sum-1", "shot:keys")
        out = build.render_page(cropped, self.ctx)
        self.assertGreater(out.index('class="shot"'), out.index('<ol class="steps">'), "a crop stays at its step")
        self.ctx.edition = "web"
        out = build.render_page(page, self.ctx)
        self.assertGreater(out.index('class="shot tall"'), out.index('<ol class="steps">'), "the web edition keeps the order")

    def test_every_shot_prints_at_one_scale(self):
        full = build.shot_figure("first-sum-1", self.ctx)
        crop = build.shot_figure("keys", self.ctx)
        width = lambda s: float(s.split("width: ")[1].split("mm")[0])
        self.assertAlmostEqual(width(full) / 390, width(crop) / 374, places=3)

    def test_unknown_picture_or_missing_capture_stops_the_build(self):
        with self.assertRaisesRegex(build.BuildError, r'en/first-sum.md: shot "nope" has no picture'):
            build.shot_figure("nope", self.ctx)
        with self.assertRaisesRegex(build.BuildError, r"en/first-sum.md: picture \"photo.png\""):
            build.render_page("# Add two numbers\n\nFor a sale.\n\n![A photo](photo.png)\n", self.ctx)

    def test_clip_block_has_a_qr_only_when_web_is_enabled(self):
        with_web = build.clip_block("reuse", self.ctx, "pdf")
        self.assertIn('class="strip"', with_web)
        self.assertIn('class="qr"', with_web)
        self.assertIn("example.com/manual/en/#reuse", with_web)
        self.assertEqual(with_web.count("<img"), 3)
        other = Path(tempfile.mkdtemp())
        try:
            ctx = build.context(make_manual(other, web=False), "en")
            pdf_only = build.clip_block("reuse", ctx, "pdf")
            self.assertNotIn("qr", pdf_only)
            self.assertNotIn("example.com", pdf_only)
            self.assertNotIn("example.com", build.book_html(ctx))
            width = lambda s: float(s.split('<li style="width: ')[1].split("mm")[0])
            self.assertLess(width(with_web) + 6, width(pdf_only), "the QR code takes a cell of the frame row")
        finally:
            shutil.rmtree(other)

    def test_frame_row_is_as_wide_as_its_frames_and_gaps(self):
        out = build.clip_block("reuse", self.ctx, "pdf")
        frame = float(out.split('<li style="width: ')[1].split("mm")[0])
        row = float(out.split('<ol class="frames" style="width: ')[1].split("mm")[0])
        self.assertAlmostEqual(row, 3 * frame + 2 * 3, places=0)

    def test_a_wide_target_gets_a_pill_and_a_key_a_ring(self):
        meta = self.tmp / "build" / "clips" / "en" / "reuse-1.json"
        out = drawn(build.clip_block("reuse", self.ctx, "pdf"))
        self.assertIn('<circle class="tap"', out)
        meta.write_text(json.dumps({"width": 390, "height": 844, "scale": 1, "tap": {"x": 270, "y": 20, "w": 96, "h": 30}}))
        out = drawn(build.clip_block("reuse", self.ctx, "pdf"))
        self.assertIn('<rect class="tap"', out, "a button wider than tall: a pill around it, not a ring through its label")
        self.assertRegex(out, r'<rect class="tap" x="266" y="16" width="104" height="38" rx="19"')

    def test_qr_code_sits_in_the_frame_row(self):
        out = build.clip_block("reuse", self.ctx, "pdf")
        row = out.split('<div class="strip-row">')[1]
        self.assertLess(row.index("</ol>"), row.index('class="qr-cell"'), "after the last frame")
        self.assertIn('class="strip-link"', out.split('class="qr-cell"')[1], "the typeable link under the row")

    def test_web_clip_is_a_video_with_a_gif_link(self):
        ctx = build.context(self.manual, "en", edition="web")
        out = build.clip_block("reuse", ctx, "web")
        self.assertIn('id="reuse"', out)
        self.assertIn("<video controls muted playsinline loop", out)
        self.assertIn('type="video/mp4"', out)
        self.assertLess(out.index('type="video/mp4"'), out.index('type="video/webm"'), "MP4 first, WebM as the fallback")
        self.assertIn(".gif", out)

    def test_accent_below_3_to_1_fails(self):
        self.assertLess(build.check_accent("#FACC15"), 3)
        self.assertGreaterEqual(build.check_accent("#C2410C"), 3)
        other = Path(tempfile.mkdtemp())
        try:
            with self.assertRaisesRegex(build.BuildError, "contrast"):
                build.build(make_manual(other, accent="#FACC15"), "en", pdf=False, web=False)
        finally:
            shutil.rmtree(other)

    @unittest.skipUnless(has("weasyprint"), "WeasyPrint")
    def test_fetcher_refuses_files_outside_the_manual(self):
        fetcher = build.safe_fetcher([self.tmp])
        fetch = getattr(fetcher, "fetch", fetcher)
        with self.assertRaisesRegex(ValueError, "outside the manual"):
            fetch("file:///etc/passwd")
        with self.assertRaisesRegex(ValueError, "outside the manual"):
            fetch("https://example.com/tracker.png")

    def test_the_pdf_reads_only_files_under_its_folders(self):
        root = self.tmp.resolve()
        inside = root / "build" / "shots" / "en" / "first-sum-1.png"
        (root / "out").symlink_to("/etc")
        self.assertTrue(build._allowed(inside.as_uri(), [root]))
        self.assertTrue(build._allowed("data:image/png;base64,AAAA", [root]))
        self.assertFalse(build._allowed("file:///etc/passwd", [root]))
        self.assertFalse(build._allowed(f"file://{root}/en/../../../etc/passwd", [root]), "no climbing out")
        self.assertFalse(build._allowed(f"file://{root}/out/passwd", [root]), "no link out")
        self.assertFalse(build._allowed("https://example.com/tracker.png", [root]), "nothing from the network")

    def test_a_shot_named_like_a_clip_frame_keeps_its_own_picture_on_the_web(self):
        shots = json.loads((self.tmp / "shots.json").read_text())
        shots["shots"].append({"id": "reuse-1", "route": "", "actions": []})
        (self.tmp / "shots.json").write_text(json.dumps(shots))
        png(self.tmp / "build" / "shots" / "en" / "reuse-1.png", 374, 420, (200, 0, 0))
        (self.tmp / "build" / "shots" / "en" / "reuse-1.json").write_text(
            json.dumps({"width": 374, "height": 420, "scale": 1, "highlights": [], "masks": []}))
        (self.tmp / "en" / "first-sum.md").write_text(PAGE + "\n![The total](shot:reuse-1)\n")
        out = build.build(self.manual, "en", pdf=False, web=True, clips=False)
        page = Path(out["web"]).read_text()
        shot_src = re.search(r'<img src="(media/[^"]+)" alt="The total"', page).group(1)
        poster_src = re.search(r'poster="(media/[^"]+)"', page).group(1)  # the clip's first frame
        self.assertNotEqual(shot_src, poster_src)
        from PIL import Image

        with Image.open(Path(out["web"]).parent / shot_src) as im:
            self.assertEqual(im.size, (374, 420), "the shot, not the clip's first frame")
        with Image.open(Path(out["web"]).parent / poster_src) as im:
            self.assertEqual(im.size, (390, 844), "the clip's frame, not the shot")
        self.assertIn('<script src="../assets/web.js" defer></script>', page)
        self.assertTrue((Path(out["web"]).parents[1] / "assets" / "web.js").exists())

    def test_clips_are_found_with_a_title_or_brackets_in_the_alt(self):
        md = '![Adding [AC] up](clip:reuse "After step 2")\n![b](clip:other)\n![c](shot:keys)'
        self.assertEqual(build.cited_clips([md]), ["other", "reuse"])

    def test_brand_colours_must_be_colours_even_without_the_validator(self):
        manual = json.loads(self.manual.read_text())
        manual["brand"]["paper"] = "#FFFFFF;}</style><script>alert(1)</script><style>"
        self.manual.write_text(json.dumps(manual))
        with self.assertRaisesRegex(build.BuildError, r"brand\.paper"):
            build.build(self.manual, "en", pdf=False, web=True, clips=False)

    def test_the_app_name_cannot_end_the_style_element(self):
        self.ctx.manual["app"] = 'Calc"} </style><script>alert(1)</script>'
        css = build.page_css(self.ctx)
        self.assertNotIn("</style>", css)
        self.assertNotIn('Calc"}', css)

    def test_a_language_that_is_not_a_code_stops_the_build(self):
        escaped = f"../../escaped-{self.tmp.name}"  # build/<lang> would land beside the manual's folder
        manual = json.loads(self.manual.read_text())
        manual["languages"] = [escaped]
        manual["messages"] = {escaped: "en.json"}
        self.manual.write_text(json.dumps(manual))
        with self.assertRaisesRegex(build.BuildError, "language code"):
            build.build(self.manual, escaped, pdf=False, web=True, clips=False)
        other = Path(tempfile.mkdtemp())
        try:
            with self.assertRaisesRegex(build.BuildError, "language code"):
                build.context(make_manual(other), "en/../../x")
        finally:
            shutil.rmtree(other)
        outside = self.tmp.parent / f"escaped-{self.tmp.name}"
        try:
            self.assertFalse((outside / "manual.html").exists(), "nothing written outside build/")
            self.assertEqual(build.main([str(self.manual), "--no-pdf"]), 1)
        finally:
            shutil.rmtree(outside, ignore_errors=True)

    def test_brand_files_come_from_the_app_and_are_of_their_kind(self):
        outer = Path(tempfile.mkdtemp())
        try:
            app = outer / "app"
            (app / ".git").mkdir(parents=True)
            (app / ".env").write_text("SECRET=1")
            png(app / "public" / "logo.png", 200, 80, (200, 0, 0))
            png(outer / "secret.png", 10, 10)
            (app / "docs" / "manual").mkdir(parents=True)
            manual_path = make_manual(app / "docs" / "manual")

            def with_brand(**brand):
                manual = json.loads(manual_path.read_text())
                manual["brand"].update(brand)
                manual_path.write_text(json.dumps(manual))

            with_brand(logo="../../public/logo.png")
            self.assertEqual(build.brand_files(*build.load_manual(manual_path)[:2]), [app / "public" / "logo.png"])
            with_brand(logo=None, fonts=["../../.env"])
            with self.assertRaisesRegex(build.BuildError, r"brand\.fonts.*\.ttf"):
                build.build(manual_path, "en", pdf=False, web=True, clips=False)
            self.assertFalse(list((app / "docs" / "manual" / "build").rglob(".env")))
            with_brand(logo="../../../secret.png", fonts=[])
            with self.assertRaisesRegex(build.BuildError, r"brand\.logo.*outside the app"):
                build.build(manual_path, "en", pdf=False, web=False, clips=False)
        finally:
            shutil.rmtree(outer)

    def test_back_page_names_the_app_version_when_given(self):
        self.assertIn("Calculator, user manual", build._back(self.ctx))
        self.ctx.manual["version"] = "2.3"
        self.assertIn("Calculator 2.3, user manual", build._back(self.ctx))

    def test_web_edition_writes_its_page_and_media(self):
        out = build.build(self.manual, "en", pdf=False, web=True, clips=False)
        page = Path(out["web"]).read_text()
        self.assertIn('id="reuse"', page)
        self.assertIn('<html lang="en">', page)
        media = Path(out["web"]).parent / "media"
        self.assertTrue((media / "clip-reuse.mp4").exists())
        self.assertTrue(any(p.suffix == ".webp" for p in media.iterdir()))

    def test_a_picture_no_page_shows_any_more_leaves_the_web_media(self):
        out = build.build(self.manual, "en", pdf=False, web=True, clips=False)
        media = Path(out["web"]).parent / "media"
        (media / "shot-gone.webp").write_bytes(b"x")
        build.build(self.manual, "en", pdf=False, web=True, clips=False)
        self.assertFalse((media / "shot-gone.webp").exists())
        self.assertTrue((media / "clip-reuse.mp4").exists())

    def test_a_manual_without_a_web_edition_leaves_no_web_folder(self):
        build.build(self.manual, "en", pdf=False, web=True, clips=False)
        manual = json.loads(self.manual.read_text())
        manual["web"] = {"enabled": False}
        self.manual.write_text(json.dumps(manual))
        build.build(self.manual, "en", pdf=False, clips=False)
        self.assertFalse((self.tmp / "build" / "web").exists())

    def test_turning_the_web_off_for_one_build_keeps_the_published_folder(self):
        build.build(self.manual, "en", pdf=False, web=True, clips=False)
        build.build(self.manual, "en", pdf=False, web=False, clips=False)
        self.assertTrue((self.tmp / "build" / "web" / "en" / "index.html").exists())

    def test_the_web_root_links_only_the_languages_built(self):
        web = self.tmp / "web"
        (web / "en").mkdir(parents=True)
        (web / "en" / "index.html").write_text("<p>en</p>")
        build._web_root(web, ["en", "fr"])
        root = (web / "index.html").read_text()
        self.assertIn('href="en/"', root)
        self.assertNotIn('href="fr/"', root)
        self.assertIn('url=en/', root, "one language built: the root goes straight to it")


def pdf_figures(pdf_path):
    """Every Figure in a tagged PDF's structure tree, as (page number, alt text)."""
    import ctypes

    import pypdfium2 as pdfium
    import pypdfium2.raw as raw

    def text(fn, element):
        n = fn(element, None, 0)
        if n <= 2:
            return ""
        buf = ctypes.create_string_buffer(n)
        fn(element, buf, n)
        return buf.raw[:n - 2].decode("utf-16-le")

    found = []

    def walk(element, page_number):
        if text(raw.FPDF_StructElement_GetType, element) == "Figure":
            found.append((page_number, text(raw.FPDF_StructElement_GetAltText, element)))
        for i in range(raw.FPDF_StructElement_CountChildren(element)):
            child = raw.FPDF_StructElement_GetChildAtIndex(element, i)
            if child:
                walk(child, page_number)

    doc = pdfium.PdfDocument(pdf_path)
    for i in range(len(doc)):
        page = doc[i]  # open while its tree is read
        tree = raw.FPDF_StructTree_GetForPage(page.raw)
        for k in range(raw.FPDF_StructTree_CountChildren(tree)):
            walk(raw.FPDF_StructTree_GetChildAtIndex(tree, k), i + 1)
        raw.FPDF_StructTree_Close(tree)
    return found


@unittest.skipUnless(HAS_PDF, "WeasyPrint and pypdfium2: run skills/user-manual/scripts/setup.sh")
class PdfTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_pdf_is_a5_for_phone_audience_and_has_the_cover_first(self):
        import pypdfium2 as pdfium

        out = build.build(make_manual(self.tmp), "en", pdf=True, web=False, clips=False)
        self.assertTrue(out["pdf"].endswith("calculator-manual-en.pdf"))
        doc = pdfium.PdfDocument(out["pdf"])
        width, height = doc[0].get_size()
        self.assertAlmostEqual(width, 419.5, delta=0.6)
        self.assertAlmostEqual(height, 595.3, delta=0.6)
        self.assertIn("Calculator", doc[0].get_textpage().get_text_range())
        self.assertGreaterEqual(len(doc), 4)  # cover, contents, a job, the back page
        import pypdfium2.raw as raw

        self.assertTrue(raw.FPDFCatalog_IsTagged(doc.raw), "the PDF is tagged (PDF/UA)")
        self.assertEqual(doc.get_metadata_dict().get("Title"), "Calculator: User manual")

    def test_a_logo_from_the_app_prints_on_the_cover(self):
        import pypdfium2 as pdfium

        app = self.tmp / "app"
        (app / ".git").mkdir(parents=True)
        png(app / "public" / "logo.png", 400, 160, (220, 0, 0))
        (app / "docs" / "manual").mkdir(parents=True)
        manual_path = make_manual(app / "docs" / "manual")
        manual = json.loads(manual_path.read_text())
        manual["brand"]["logo"] = "../../public/logo.png"
        manual_path.write_text(json.dumps(manual))
        out = build.build(manual_path, "en", pdf=True, web=False, clips=False)
        cover = pdfium.PdfDocument(out["pdf"])[0].render(scale=1).to_pil().convert("RGB")
        red = sum(1 for r, g, b in cover.getdata() if r > 180 and g < 60 and b < 60)
        self.assertGreater(red, 100, "the logo is on the cover")

    def test_every_figure_in_the_pdf_has_alt_text(self):
        out = build.build(make_manual(self.tmp), "en", pdf=True, web=True, clips=False)
        figures = pdf_figures(out["pdf"])
        self.assertGreaterEqual(len(figures), 5, "cover, a shot, three clip frames, the QR codes")
        self.assertEqual([f for f in figures if not f[1].strip()], [], "PDF/UA: every figure has alt text")

    def test_a_renamed_app_leaves_one_pdf_per_language(self):
        manual_path = make_manual(self.tmp)
        old = self.tmp / "build" / "en" / "adder-manual-en.pdf"
        old.parent.mkdir(parents=True)
        old.write_bytes(b"%PDF-old")
        other = self.tmp / "build" / "en" / "notes.pdf"
        other.write_bytes(b"%PDF-mine")
        out = build.build(manual_path, "en", pdf=True, web=False, clips=False)
        self.assertFalse(old.exists(), "the book from before the rename is gone")
        self.assertTrue(Path(out["pdf"]).exists())
        self.assertTrue(other.exists(), "a PDF that is not a manual stays")

    def test_a_weasyprint_without_pdf_ua_writes_an_untagged_pdf_and_says_so(self):
        import io
        from contextlib import redirect_stderr
        from unittest import mock

        import pypdfium2 as pdfium
        import pypdfium2.raw as raw
        import weasyprint.pdf

        err = io.StringIO()
        with mock.patch.dict(weasyprint.pdf.VARIANTS), redirect_stderr(err):
            del weasyprint.pdf.VARIANTS["pdf/ua-1"]
            out = build.build(make_manual(self.tmp), "en", pdf=True, web=False, clips=False)
        self.assertFalse(raw.FPDFCatalog_IsTagged(pdfium.PdfDocument(out["pdf"]).raw))
        self.assertIn("PDF/UA", err.getvalue())

    def test_a_fault_while_writing_a_tagged_pdf_is_not_hidden(self):
        from unittest import mock

        import weasyprint

        def fails_when_tagged(doc, target, pdf_variant=None, **kw):
            if pdf_variant:
                raise ValueError("a fault inside WeasyPrint")
            Path(target).write_bytes(b"%PDF-1.7 untagged")

        with mock.patch.object(weasyprint.HTML, "write_pdf", autospec=True, side_effect=fails_when_tagged):
            with self.assertRaises(ValueError):
                build.build(make_manual(self.tmp), "en", pdf=True, web=False, clips=False)

    def test_a_pdf_too_heavy_to_send_stops_the_build(self):
        from unittest import mock

        with mock.patch.object(build, "PDF_BUDGET_MB", 0.001):
            with self.assertRaisesRegex(build.BuildError, r"calculator-manual-en\.pdf is [0-9.]+ MB, over the 0.001 MB"):
                build.build(make_manual(self.tmp), "en", pdf=True, web=False, clips=False)

    def test_pdf_is_a4_for_desk_audience(self):
        import pypdfium2 as pdfium

        out = build.build(make_manual(self.tmp, audience="desk"), "en", pdf=True, web=False, clips=False)
        width, height = pdfium.PdfDocument(out["pdf"])[0].get_size()
        self.assertAlmostEqual(width, 595.3, delta=0.6)
        self.assertAlmostEqual(height, 841.9, delta=0.6)


if __name__ == "__main__":
    unittest.main()
