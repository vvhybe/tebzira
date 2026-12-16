// Reads an inspiration-board site (inspiration.md § 4) the same way every time, so the board's
// columns can be counted: the faces it loads (by file, since computed names are often hashed),
// the motion libraries on the page, the curves its CSS declares, how much moves on arrival,
// its ground and text colours by area, and its height in screens. Open the live site first,
// close the cookie banner, wait for the intro to finish, then run it at 1440 and again at 390.
// Colours are an approximation from computed styles (fixed and nested layers overlap); check them
// against the screenshot.
// Pass as the `filename` of browser_run_code_unsafe.
async (page) => {
  return await page.evaluate(async () => {
    await document.fonts.ready;
    const report = { url: location.href, width: innerWidth };

    // Faces: what the page actually loaded, and the files they came from
    const faces = new Map();
    for (const f of document.fonts) {
      if (f.status !== 'loaded') continue;
      const family = f.family.replace(/^["']|["']$/g, '');
      if (!faces.has(family)) faces.set(family, new Set());
      faces.get(family).add(`${f.weight}${f.style === 'normal' ? '' : ' ' + f.style}`);
    }
    report.faces = [...faces].map(([family, cuts]) => ({ family, cuts: [...cuts].sort() }));
    report.fontFiles = performance.getEntriesByType('resource')
      .map((e) => e.name)
      .filter((n) => /\.(woff2?|ttf|otf)(\?|$)/i.test(n))
      .map((n) => n.split('/').pop().split('?')[0]);
    const used = new Map();
    for (const el of document.querySelectorAll('h1, h2, h3, p, li, a, button')) {
      const text = (el.textContent || '').trim();
      if (!text || el.getBoundingClientRect().height === 0) continue;
      const family = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
      used.set(family, (used.get(family) || 0) + text.length);
    }
    report.facesSetting = [...used].sort((a, b) => b[1] - a[1]).map(([family, chars]) => ({ family, chars }));

    // Motion libraries on the page (globals, markers they leave, or the scripts' file names)
    const scripts = [...document.scripts].map((s) => s.src).join(' ');
    const html = document.documentElement;
    const has = {
      gsap: !!window.gsap || /gsap/i.test(scripts),
      scrollTrigger: !!(window.ScrollTrigger || (window.gsap && window.gsap.core && /ScrollTrigger/.test(scripts))),
      lenis: !!window.lenis || !!window.Lenis || html.classList.contains('lenis') || /lenis/i.test(scripts),
      locomotive: html.classList.contains('has-scroll-smooth') || /locomotive/i.test(scripts),
      three: !!window.THREE || /three(\.module)?(\.min)?\.js/i.test(scripts),
      webgl: [...document.querySelectorAll('canvas')].some((c) => {
        try { return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
      }),
      motionOne: /motion(\.dev|@|\/dist)/i.test(scripts) || !!window.Motion,
      barba: !!window.barba || /barba/i.test(scripts),
    };
    report.libraries = Object.keys(has).filter((k) => has[k]);

    // Curves and durations the CSS declares (same-origin sheets only; cross-origin ones are counted)
    const curves = new Map();
    let unreadable = 0;
    const scan = (rules) => {
      for (const rule of rules) {
        if (rule.style) {
          for (const prop of ['transition-timing-function', 'animation-timing-function', 'transition', 'animation']) {
            const v = rule.style.getPropertyValue(prop);
            for (const m of v.matchAll(/cubic-bezier\([^)]*\)|\b(ease-in-out|ease-out|ease-in|linear|steps\([^)]*\))\b/g)) {
              curves.set(m[0], (curves.get(m[0]) || 0) + 1);
            }
          }
        }
        if (rule.cssRules) scan(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try { scan(sheet.cssRules); } catch { unreadable++; }
    }
    report.cssCurves = [...curves].sort((a, b) => b[1] - a[1]).map(([curve, rules]) => ({ curve, rules }));
    if (unreadable) report.cssUnreadableSheets = unreadable;
    report.runningAnimations = document.getAnimations().length;

    // Ground and text by area: each visible element's own opaque background, minus its children's
    const area = (r) => Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, r.height);
    const grounds = new Map();
    const opaque = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
    for (const el of document.querySelectorAll('body, body *')) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || !opaque(s.backgroundColor)) continue;
      let own = area(el.getBoundingClientRect());
      for (const child of el.children) {
        if (opaque(getComputedStyle(child).backgroundColor)) own -= area(child.getBoundingClientRect());
      }
      if (own > 0) grounds.set(s.backgroundColor, (grounds.get(s.backgroundColor) || 0) + own);
    }
    const page = Math.max(document.documentElement.scrollHeight, innerHeight) * innerWidth;
    report.grounds = [...grounds].sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([color, a]) => ({ color, share: `${Math.min(100, Math.round((a / page) * 100))}%` }));
    const inks = new Map();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent.trim();
      if (!text || !n.parentElement) continue;
      const color = getComputedStyle(n.parentElement).color;
      inks.set(color, (inks.get(color) || 0) + text.length);
    }
    report.textColors = [...inks].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([color, chars]) => ({ color, chars }));

    report.screensTall = Math.round((document.documentElement.scrollHeight / innerHeight) * 10) / 10;
    report.images = document.images.length;
    report.videos = document.querySelectorAll('video').length;
    return report;
  });
}
