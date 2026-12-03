# Fix recipes

One entry per audit rule ID. Each gives the smallest change that fixes the finding. Replace `var(--…)` with your spec's tokens. AI-tell rules (G1–G19) are in `ai-tells.md`.

Before fixing many findings by hand, check whether the **foundation block** below fixes them at once (type scale, spacing, radii, buttons, focus). Paste it, map existing classes onto it, re-audit.

## Foundation block

```css
:root {
  /* colour: from your direction / spec */
  --bg: #f6f3ec; --surface: #fffdf8; --ink: #1b1a17; --muted: #5d584e; --line: #dcd5c6;
  --accent: #8f2d1f; --accent-ink: #fff;
  /* type */
  --font-display: Charter, 'Sitka Text', Cambria, serif;
  --font-text: system-ui, 'Segoe UI', Roboto, sans-serif;
  --step--1: 14px; --step-0: 17px; --step-1: 20px; --step-2: 24px; --step-3: 30px; --step-4: 40px;
  --step-5: clamp(36px, 5vw, 60px);
  /* space */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px; --s7: 48px; --s8: 64px; --s9: 96px;
  --section-y: var(--s9); --container: 1120px; --gutter: 24px;
  /* shape */
  --radius-sm: 4px; --radius: 10px; --radius-pill: 999px;
}
@media (max-width: 767px) { :root { --section-y: var(--s8); --gutter: 16px; } }

body { margin: 0; background: var(--bg); color: var(--ink); font: var(--step-0)/1.6 var(--font-text); }
h1, h2, h3 { font-family: var(--font-display); line-height: 1.1; margin: 0 0 var(--s4); }
h1 { font-size: var(--step-5); line-height: 1.05; max-width: 18ch; }
h2 { font-size: var(--step-4); }
h3 { font-size: var(--step-1); line-height: 1.3; }
p { margin: 0 0 var(--s4); max-width: 65ch; }
small, .meta { font-size: var(--step--1); color: var(--muted); }

.container { max-width: var(--container); margin-inline: auto; padding-inline: var(--gutter); }
section { padding-block: var(--section-y); }

.btn { display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px; border-radius: var(--radius-sm);
       font: 600 16px/1 var(--font-text); text-decoration: none; border: 1px solid transparent; cursor: pointer; }
.btn-primary { background: var(--accent); color: var(--accent-ink); }
.btn-primary:hover { filter: brightness(0.92); }
.btn-secondary { border-color: var(--ink); color: var(--ink); background: transparent; }
.btn-secondary:hover { background: var(--ink); color: var(--bg); }
.link { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.link:hover { text-decoration-thickness: 2px; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) { .btn, .link { transition: filter .15s ease-out, background-color .15s ease-out; } }
```

---

## Rendering & breakage

**R1 horizontal-overflow** (page scrolls sideways on a phone)
- For each element in "Where": replace `width: 960px` with `width: 100%; max-width: 960px;`. For grids: `grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr))` or switch to `1fr` under 768px.
- Long numbers or words forcing a grid track wider: `min-width: 0` on grid children, smaller `font-size` with `clamp()`.
- Images and SVG: `max-width: 100%; height: auto;`.
- Do not "fix" it with `overflow-x: hidden` on `body`: that hides content instead of fitting it.

**R2 content-cut-off** (content clipped at the screen edge)
- Same as R1 for the listed box. For text: `overflow-wrap: anywhere;` plus smaller `clamp()` size; remove `white-space: nowrap`.

**R3 text-overlap**
- Find the negative margin, `position: absolute` or `transform: translate` that pulls one block onto another; remove it or give the block real space (`margin-top` equal to the overlap height).
- Text over an image on purpose: keep the text inside a panel with its own background.

**R4 decoration-over-content** (a line or shape painted across text or cards)
```css
.steps { position: relative; isolation: isolate; }
.steps::before { z-index: -1; }          /* line goes behind the cards */
.steps > * { position: relative; }       /* or: cards paint above the line */
```
Or move the line so it runs through the gaps, or delete it.

**R5 broken-image**: fix the `src`, or replace with an inline SVG drawing of the real subject.

**R6 headline-overflows-phone**: `h1 { font-size: clamp(34px, 9vw, 72px); overflow-wrap: break-word; }`.

## Layout, spacing & hierarchy

**L1 oversized-headline**
```css
h1 { font-size: clamp(36px, 5vw, 64px); line-height: 1.05; max-width: 16ch; }
```
Then shorten the sentence if it still wraps to 3+ lines at 1440px. On phones aim for ≤ 4 lines with the primary button visible in the first screen.

**L2 hero-visual-below-fold**
- First shrink the H1 (L1) and the hero's top padding (`padding-top: var(--s8)`).
- Still below? Use two columns at ≥ 1024px:
```css
.hero .container { display: grid; grid-template-columns: 1.05fr 1fr; gap: var(--s7); align-items: center; }
@media (max-width: 1023px) { .hero .container { grid-template-columns: 1fr; } }
```

**L3 hierarchy-inverted / L4 weak-section-headings**: map every heading to the scale: H1 `--step-5`, H2 `--step-4`, H3 `--step-1`, body `--step-0`. Each level visibly smaller than the one above.

**L5 unexplained-gap**: the report names the margins/paddings that add up. Delete one-off values (e.g. `.how { margin-top: 240px }`) and give every section `padding-block: var(--section-y)`.

**L6 sections-cramped / L7 uneven-section-rhythm**: same: one `--section-y` for every section, `0` margins between sections.

**L8 off-grid-section**: wrap the section's content in the shared `.container`. If it should be narrower, centre a narrower column inside the container:
```html
<section id="faq"><div class="container"><div style="max-width: 720px">…</div></div></section>
```
(left edge stays on the grid if the column is left-aligned; or add `margin-inline: auto` to centre it on purpose).

**L9 row-misaligned**: remove the offset on the outlier (`margin-top`, `transform: translateY`). Emphasise it in place:
```css
.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--s5); align-items: stretch; }
.plan--featured { border: 2px solid var(--accent); }
```

**L10 ragged-cards**
```css
.card { display: flex; flex-direction: column; }
.card .btn, .card .link:last-child { margin-top: auto; }
```

**L11 content-against-edge**: give the coloured panel `padding: var(--s7) var(--s6)` (same as other sections).

## Typography

**T1 text-too-small / T2 body-text-too-small**: labels and captions `--step--1` (14px), reading text `--step-0` (16–18px). Nothing visible under 12px.

**T3 two-body-fonts / T4 too-many-typefaces**: one `--font-text` for all reading text; `--font-display` for headings only; mono only for code/data. Search the CSS for every `font-family` and replace with the two tokens.

**T5 heading-line-height-unset**: `h1, h2 { line-height: 1.05–1.15 }`, `h3 { line-height: 1.25 }`.

**T6 body-line-height**: `p, li { line-height: 1.55–1.7 }` (CJK: 1.7–1.9).

**T7 lines-too-long**: `p { max-width: 65ch; }` (CJK: `max-width: 38em`). Keep the section wide; narrow the text.

**T8 no-type-scale / T9 too-many-weights**: replace every `font-size` with a `--step-*` token and every `font-weight` with 400, 600 or 700/800.

## Colour & contrast

**C1 low-contrast-text**: apply the colour the report suggests ("text → #…" or "background → #…"). Typical safe values: secondary text on white `#5f5f5f`–`#6b6b6b`; on dark `#a8a8a8`+. Light text on a light gradient: switch the text to `--ink`, or make the panel dark (`--ink` background, `--bg` text). Re-audit: suggestions are computed against the measured background.

**C2 text-over-image**:
```css
.hero-photo { background: linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url(photo.jpg) center/cover; color: #fff; }
```

## Interaction & affordances

**I1 focus-removed**: delete `:focus { outline: none }` (or `outline: 0`), then add `:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }`.

**I2 fake-affordance**: either remove `cursor: pointer` and the `:hover` transform/shadow from the non-clickable element, or make the whole card one link:
```html
<a class="card" href="/features/export">…</a>
```

**I3 no-hover-state**: every `.btn` gets `:hover` and `:active` (`filter: brightness(.92)` / `.85`), every text link an underline change.

**I4 dead-links**: give each `<a>` a real `href` (an anchor on the page like `#pricing` counts), or turn it into a `<button type="button">`, or remove it.

**I5 accordion-no-indicator**
```css
summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; gap: var(--s4); }
summary::-webkit-details-marker { display: none; }
summary::after { content: "+"; font-weight: 600; }
details[open] summary::after { content: "–"; }
```

**I6 nav-not-mobile**
```css
@media (max-width: 767px) {
  .nav-links { display: none; }          /* keep logo + one primary button */
  nav { padding-block: var(--s3); }
}
```
If the links are essential, add a `<details>` menu: `<details class="menu"><summary>Menu</summary>…links…</details>`.

**I7 small-tap-targets**: `min-height: 44px; display: inline-flex; align-items: center; padding-inline: 12px;` on nav links and buttons.

## Polish & consistency

**K1 too-many-radii**: keep `--radius-sm` (inputs, tags, buttons), `--radius` (panels, images) and `--radius-pill` (only for real pills). Replace every other `border-radius`.

**K2 too-many-button-styles**: keep exactly `.btn-primary`, `.btn-secondary`, `.link`. The same action ("Start trial") uses the same class everywhere.

**K3 too-many-shadows**: zero or two shadow tokens: `--shadow-1: 0 1px 2px rgba(0,0,0,.06)`, `--shadow-2: 0 8px 24px rgba(0,0,0,.08)`.

**K4 spacing-not-on-scale**: replace every margin/padding/gap with a `--s*` token (4, 8, 12, 16, 24, 32, 48, 64, 96).

**K5 inconsistent-borders**: one `--line` colour for all borders and rules.

## Copy & content

**P1 placeholder-text**: write the real copy from the brief. If information is missing, use a neutral, true sentence; never lorem ipsum.

**P2 duplicate-headings**: merge the two sections or delete one.

**P3 text-wall**: keep the 2–3 sentences that carry the point; turn the rest into a short list, a table or a visual with real numbers.

**P4 page-too-long**: delete sections that repeat earlier points. One idea per section; each section's job written in the spec.

**A1 image-without-alt**: `alt="what the image shows"`, or `alt=""` for decoration.

**D1 date-weekday-mismatch**: choose one calendar and make every date agree with it. Within one month the weekday moves with the date: if the 24th is a Monday, the 28th is a Friday and the 30th a Sunday. While you are there, check that totals equal the sum of their parts and that every figure shown twice is the same both times (hand check 7).

**G20 preset-palette-unchanged**: see `ai-tells.md`. Make the departures; don't nudge one hex digit.
