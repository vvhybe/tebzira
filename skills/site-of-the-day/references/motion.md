# Phase 4: Motion and the signature

Motion goes on after the site works still. It answers the visitor or tells the story; it never decorates for its own sake, and it never holds content hostage.

## Contents

1. The motion budget
2. Rules
3. The toolkit
4. Recipes
5. Reduced motion
6. Performance

## 1. The motion budget

The budget is an upper limit, not a checklist: at low energy (direction.md § 1) most of it stays unused.

- **One choreographed intro**, run once, in the contract's motion line (direction.md § 7). What moves and how is the contract's, never this list's. A quiet site may have none.
- **User-driven:** what answers the pointer, a drag or a key, named in the contract. A gallery takes drag and the keyboard.
- **State-driven:** live demos, tiles that play once when scrolled into view (with a replay), stories that follow scroll and advance on their own after the visitor lingers.
- **Scroll-linked:** transforms, opacity, a camera move. A scene that lifts or opens as you scroll (`scrub`), a trajectory that fills. Never video frames (§ 2).
- **One or two signature moments** (direction.md § 8). Never several competing ones.

Avoid identical fade-ups on every block, ambient loops everywhere, hover lift on every card, bounce easing, and any reveal that could fail to fire.

## 2. Rules

- Content is visible by default. Motion starts from an already-visible state, or it hides things only under a class an inline script sets, inside `@media (prefers-reduced-motion: no-preference)`, with a timeout that shows everything if the timeline never runs (building-blocks.md § Cinematic hero).
- Animate `transform` and `opacity` first. `clip-path`, `filter`, `mask` and `backdrop-filter` are fine when they stay smooth on a mid-range phone. Never animate `top`, `left`, `width` or `height`.
- Durations, distances and curves come from the contract's motion line (direction.md § 7). No motion line yet? Write one first (direction.md § 7): there is no fallback curve. Never bounce.
- Calm beats clever. A 3D-flip dialog was rejected as "jerky"; a sheet that slides was praised.
- Keep the footer, the closing call to action and anything near the bottom free of scroll reveals. Short screens may never scroll far enough to trigger them.
- Every moving thing that lasts more than five seconds can be paused.
- **Never tie video or image-sequence frames to the scroll.** It looks perfect in screenshots and feels like dragging the film by hand. A 312-frame walk over a 700svh pin was rejected on first touch. Let video play in real time, and let the scroll move a mask, a window or a camera around it.
- **Pinned scenes stay short.** About two screens of travel. Count the wheel ticks: if more than about 15 pass before new content arrives, cut it.
- **No sound the visitor didn't start.** A noise bed behind a toggle was called creepy and removed. A video's own sound on request, and sound inside an experience the visitor starts, with a visible mute (media.md § 11), are fine.
- **Time-based, not frame-based.** Damping and press-and-hold use the elapsed time (`1 - Math.exp(-dt * k)`), so a slow device arrives at the same moment.

## 3. The toolkit

- **GSAP + ScrollTrigger** for timelines, scrubbed scroll and pinned scenes. Wrap everything in `gsap.matchMedia()` with `'(prefers-reduced-motion: no-preference)'`, and clean up with `ctx.revert()` on unmount.
- **Native scroll** by default. **Lenis** only when the contract names a scene that needs it (chapters that advance on their own), with the reason; then drive ScrollTrigger from it and use `lenis.scrollTo` for in-page links. Check the keyboard and find-in-page with it on.
- **IntersectionObserver** for "play once when seen" and for reading lines.
- **`requestAnimationFrame`** writing straight to the DOM for anything tied to video time or pointer position, so React doesn't re-render 60 times a second.
- **CSS scroll-driven animations** (`animation-timeline: view()` / `scroll()`) for simple scroll-linked effects, inside `@supports (animation-timeline: scroll())` with a static fallback.
- **View Transitions** for state changes that should morph (a card into its detail), and `@starting-style` to animate elements in from `display: none`.
- **Canvas 2D or WebGL** when the signature needs it (a particle singularity on the 404, a 3D mascot: three-d.md). Lazy-start near the viewport, pause off screen.

## 4. Recipes

Each recipe was one brand's device. Take its mechanics and traps; take the device only when the contract names it, with the inventory row that earns it (tells.md § Borrowed devices). Masked lines, pointer depth, a magnetic button and smooth scroll are on most award sites: check the board's trends (inspiration.md § 5) before you take one.

- **Masked headline lines.** Each line in an `overflow-hidden` wrapper, the text rising from `yPercent: 110`. Add bottom padding and an equal negative margin to the mask so descenders aren't clipped, and check the accent face's descenders at the largest size.
- **Pointer depth.** `gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' })` per layer, scaled by `data-depth`; fine pointers only (`matchMedia('(pointer: fine)')`).
- **Scroll lift.** One ScrollTrigger with `scrub: true` on the hero scene: it rises and fades a little as the next section arrives.
- **Play once on view.** A tile's state machine starts when it enters, cleans up its timers on leave or unmount, and exposes a replay. Under reduced motion it renders the end state.
- **Auto-advance stories.** Track the active chapter; when the visitor has lingered for the chapter's length, glide to the next step (`lenis.scrollTo(next, { duration: 1.2 })`). Treat a landing that doesn't arrive (the visitor scrolled away) as a cancel, and fall back to looping the chapter.
- **Count-up numbers.** Render the final value in HTML; on view, tween from zero with `requestAnimationFrame` and an ease-out; with reduced motion, do nothing.
- **Re-keyed rise-ins.** Changing a React `key` remounts an element and replays its CSS animation: the cheapest way to animate a caption change or a "changed" flash.
- **Magnetic call to action.** Use the CSS `translate` property (not `transform`) so it composes with other transforms; fine pointers only; release with a spring-like ease.
- **Refresh after layout changes.** Scroll triggers measure once. Accordions, tabs, fonts and late images move things. Mount `assets/ScrollTriggerRefresh.tsx` once in the layout.
- **A character walking a map.** Position comes from the scroll: sample the trail once, then look up the point at the map height under a fixed line on screen, so the character keeps pace with the page. The stride is a CSS `steps()` animation that slides a strip behind a small window (compositor only), and it runs only while the character moves. Standing still shows its own cell. Mirror it by direction of travel. Where the strip comes from: media.md § 10.
- **The real sky.** The sun and the moon from the place's coordinates and the clock (the NOAA approximation, no service), the moon's phase from the synodic month, lit on the side facing the sun. Keep both in the gap the headline leaves, give the words a soft shade from dawn to dusk, and replay the last ninety minutes on arrival so a morning visit sees a sunrise. A `?sky=22:30` parameter lets the owner see the night by day.
- **Noise to clarity.** For a moment the visitor starts: domain-warped noise, a flickering grain and darting specks that fade as it progresses, while an ordered pattern (the brand's geometry) comes back sharp. A ring travels out at each step. With reduced motion, a few still frames show the same progress.
- **Depth from the brand's geometry.** A faint lattice pooled with a radial mask in a section's open space, and a motif bleeding off one edge that turns very slowly and drifts slower than the page with CSS scroll-driven animation (`animation-timeline: view()` inside `@supports`). Lines at about 0.1 to 0.25 opacity on dark grounds, less on light ones; text always reads first.
- **A scroll sensor.** Nothing at rest. On a real rush (an agitation that rises fast and settles slowly), a nervous line and one word ("gently") appear and fade; give the word a gap before it hides so it doesn't flicker.

## 5. Reduced motion

With `prefers-reduced-motion: reduce`: no intro, no autoplay, no parallax, no auto-advance; tiles and counters show their final state; videos show their poster with a play button; transitions use `motion-reduce:` variants or none. Test it (verification.md): every intro target visible, nothing playing.

## 6. Performance

- Keep main-thread work out of scroll handlers; read layout once, write in rAF.
- Pause video, canvas and WebGL when off screen or when the tab is hidden (`document.visibilityState`).
- Hero video: `playsInline muted loop preload="metadata"`, a poster, WebM first then MP4; play only while visible.
- Check a mid-range phone in your own Chromium (verification.md § 9) with the CPU throttled 4× (`Emulation.setCPUThrottlingRate` over CDP), and record a trace. If a moment drops below about 50 fps, simplify it before you polish it.
- Write the motion libraries' total gzipped size in the contract, and load anything the first screen doesn't use later.
