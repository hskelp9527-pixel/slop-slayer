# Art directions

Ten starting points. Each one is a complete, contrast-checked token set plus the moves that make it look intentional. **Pick one, then make it specific to the brand**: change the accent to a colour from the brand's own world, and add one signature element (section 7 of the spec). A direction used unchanged becomes the next generic look.

All font stacks use fonts already installed on common systems, so pages work offline (stacks adapted from Modern Font Stacks, CC0). Optional web fonts are listed separately.

## Choose

| The brand is mostly… | Start with | Also consider |
|---|---|---|
| Food, drink, hospitality, local shop, handmade, family business | 3 Warm Craft | 1 Editorial |
| Publishing, culture, journalism, premium services, newsletter, studio | 1 Editorial | 7 Luxury Minimal |
| B2B, finance, infrastructure, consulting, logistics, data | 2 Swiss | 4 Technical |
| Developer tool, security, AI infra, API, CLI | 4 Technical | 2 Swiss |
| Music, fashion, events, youth culture, art | 5 Brutalist Zine | 9 Cinematic Dark |
| Health, therapy, care, wellbeing, nonprofit | 6 Calm Care | 1 Editorial |
| Premium product, jewellery, hotel, architecture | 7 Luxury Minimal | 1 Editorial |
| Kids, learning, consumer app, games for families | 8 Playful Bold | 3 Warm Craft |
| Games, film, nightlife, artists | 9 Cinematic Dark | 5 Brutalist Zine |
| Dashboard, admin, internal tool, app screens | 10 Product UI | 2 Swiss |

Rules for all directions:

- One accent colour. Use it on maybe 5–10% of the page: links, the primary button, one highlight.
- Contrast pairs below are checked. If you change a colour, re-check it (the audit does this for you).
- Motion: 150–250ms `ease-out` on hover/focus only, no bounce, nothing animates on page load, and wrap it in `@media (prefers-reduced-motion: no-preference)`.

---

## 1. Editorial

**Feels like:** a well-made magazine or a university press. Confident type, lots of reading comfort, thin rules instead of boxes.

```css
:root {
  --bg: #f6f3ec; --surface: #fffdf8; --ink: #1b1a17; --muted: #5d584e;
  --line: #dcd5c6; --accent: #8f2d1f; --accent-ink: #ffffff;
  --font-display: 'Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', P052, serif;
  --font-text: Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif;
  --font-ui: system-ui, 'Segoe UI', Roboto, sans-serif;
  --radius: 2px; --section-y: 112px;
}
```

- **Type:** serif display at 44–64px, weight 400–600, line-height 1.05. Serif body 18px / 1.65. UI bits (nav, buttons, captions) in `--font-ui` 14–15px.
- **Layout:** asymmetric 12-column grid; headline spans 8 columns, text 6–7. Left-aligned. Sections divided by 1px rules, not cards. Captions under visuals.
- **Signature ideas:** a contents list with page numbers; pull quotes with a big quote mark; a dateline; footnote-style references.
- **Never:** centred everything, cards, italic accent word inside a headline.
- **Web fonts (optional):** Newsreader, Source Serif 4, Literata (display + text), with Inter Tight or Public Sans for UI.

## 2. Swiss

**Feels like:** a timetable, an annual report, a good airport sign. Strict grid, big numbers, red as a signal.

```css
:root {
  --bg: #ffffff; --surface: #f4f4f2; --ink: #0f0f0f; --muted: #545454;
  --line: #dadada; --accent: #d7261e; --accent-ink: #ffffff;
  --font-display: 'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif;
  --font-text: 'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
  --radius: 0px; --section-y: 96px;
}
```

- **Type:** one grotesk family. Headings 700, tight (`letter-spacing: -0.02em`), 40–72px. Body 17px / 1.55. Numbers large and tabular (`font-variant-numeric: tabular-nums`).
- **Layout:** visible 12-column grid, flush-left, ragged-right. Content hangs from a strong top-left. Tables instead of card grids. Hairline rules.
- **Signature ideas:** a data table that is the hero; oversized figures with tiny precise labels; a single red rule or dot marking "now".
- **Never:** shadows, rounded corners, gradients, centred layouts.
- **Web fonts:** Inter Tight, Archivo, Hanken Grotesk.

## 3. Warm Craft

**Feels like:** butcher paper, enamel signs, a kitchen ticket, a market chalkboard. Practical, warm, made by people.

```css
:root {
  --bg: #f4eee3; --surface: #fbf7ef; --ink: #231f1a; --muted: #645b50;
  --line: #dccfba; --accent: #a63a24; --accent-ink: #ffffff;
  --mustard: #d9a441;   /* fills and illustration only, never text */
  --herb: #3e5a3a;      /* second colour for small details, 6.7:1 on --bg */
  --font-display: Rockwell, 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif', 'Sitka Small', serif;
  --font-text: Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif;
  --font-mono: 'Nimbus Mono PS', 'Courier New', monospace;
  --radius: 4px; --section-y: 96px;
}
```

- **Type:** slab or antique serif headings 600–700 at 36–60px; humanist sans body 17px / 1.6. Mono for tickets, times, prices.
- **Layout:** sturdy, left-aligned, generous. Content on paper-coloured background; one or two surfaces that look like real objects (a ticket, a label), not generic cards.
- **Signature ideas:** a ticket/receipt with a dashed tear line and real items; a stamped label; a handwritten-style annotation drawn in SVG; a menu-board layout for pricing.
- **Never:** pastel gradients, glassmorphism, pill buttons, SaaS icon tiles.
- **Web fonts:** Zilla Slab, Young Serif, Fraunces (normal, not italic accents) + Work Sans or Source Sans 3.

## 4. Technical

**Feels like:** a well-kept terminal, a spec sheet, an engineering notebook. Precise, quiet, real data.

```css
:root {           /* dark */
  --bg: #0f1311; --surface: #161b19; --ink: #e6ebe8; --muted: #9aa69f;
  --line: #28302c; --accent: #63d69a; --accent-ink: #0b1a12;
  --font-display: Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif;
  --font-text: system-ui, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace;
  --radius: 6px; --section-y: 96px;
}
:root.light {     /* light variant */
  --bg: #f6f7f5; --surface: #ffffff; --ink: #101412; --muted: #4f5a54;
  --line: #dde2de; --accent: #1f7a4c; --accent-ink: #ffffff;
}
```

- **Type:** condensed or grotesk headings 600, 36–56px; body 16–17px; mono for commands, values, IDs. Mono labels only where they carry data.
- **Layout:** hero = a real terminal or code block with commands that actually match the product; diagrams in SVG with labelled parts; tables for comparisons.
- **Signature ideas:** a real CLI session with output; an architecture diagram; a changelog with dates; keyboard shortcuts rendered as keys.
- **Never:** fake "status: online" chips, "FIG. 01" labels, glowing gradients, neon on every element.
- **Web fonts:** IBM Plex Sans + IBM Plex Mono, JetBrains Mono.

## 5. Brutalist Zine

**Feels like:** a gig poster, a photocopied zine, a record sleeve. Loud on purpose, hard edges, heavy type.

```css
:root {
  --bg: #f1efe9; --surface: #ffffff; --ink: #000000; --muted: #3d3d3d;
  --line: #000000; --accent: #ff4d00; --accent-ink: #000000;  /* black text on orange: 6.3:1 */
  --font-display: 'Arial Black', 'Helvetica Neue', Impact, 'Nimbus Sans', sans-serif;
  --font-text: 'Helvetica Neue', Arial, 'Nimbus Sans', sans-serif;
  --font-mono: 'Nimbus Mono PS', 'Courier New', monospace;
  --radius: 0px; --border: 3px solid #000; --shadow: 6px 6px 0 #000; --section-y: 80px;
}
```

- **Type:** display 900, uppercase allowed for the H1 only, 56–120px but still ≤ 3 lines; body 16–17px; mono for dates and prices.
- **Layout:** thick black borders, hard offset shadows, blocks that butt against each other, a strict but visible grid. The accent is a fill, not text colour (orange text on light fails contrast).
- **Signature ideas:** a tracklist/lineup typeset like a poster; ticket stubs; sticker shapes that are actual objects from the brand.
- **Never:** soft shadows, gradients, rounded corners, pastel.
- **Web fonts:** Archivo Black, Anton, Bricolage Grotesque.

## 6. Calm Care

**Feels like:** a good clinic leaflet, a thoughtful charity report. Plain, warm, unhurried, trustworthy.

```css
:root {
  --bg: #f5f4ef; --surface: #ffffff; --ink: #1e2a26; --muted: #56625d;
  --line: #dfe1da; --accent: #2e6b57; --accent-ink: #ffffff;
  --clay: #b4684c;   /* illustration and fills only */
  --font-display: Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif;
  --font-text: Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif;
  --radius: 10px; --section-y: 104px;
}
```

- **Type:** humanist headings 500–600 at 34–52px; body 18px / 1.7 (readers may be stressed or older).
- **Layout:** one clear column for reading; facts in short lists; honest limits stated plainly (when not to use the service, prices, waiting times).
- **Signature ideas:** a "what happens next" timeline with real durations; a plain-language FAQ; a named, real person (only if provided).
- **Never:** stock "happy people" placeholders, pastel blobs, urgency tricks.
- **Web fonts:** Source Serif 4 + Source Sans 3, Lora + Nunito Sans.

## 7. Luxury Minimal

**Feels like:** a gallery wall label, a hotel key card, a jewellery catalogue. Few words, huge space, perfect type.

```css
:root {
  --bg: #f4f1ec; --surface: #faf8f4; --ink: #141312; --muted: #625d55;
  --line: #d8d2c8; --accent: #141312; --accent-ink: #f4f1ec;
  --brass: #8b6b33;  /* rules and text ≥ 24px only (4.4:1) */
  --font-display: Didot, 'Bodoni MT', 'Noto Serif Display', 'URW Palladio L', P052, Sylfaen, serif;
  --font-text: 'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif;
  --radius: 0px; --section-y: 144px;
}
```

- **Type:** Didone display 48–88px, weight 400, line-height 1.0; body 16px / 1.7, light-grey text is forbidden (stay ≥ 4.5:1).
- **Layout:** product as the hero, cropped boldly, headline and product composed together (overlap or crop, not separate columns). Very few sections.
- **Signature ideas:** catalogue numbering on products (this is the one place numbers make sense); material swatches; a single detail shot drawn large.
- **Never:** glow, gradients, many colours, badges, emoji.
- **Web fonts:** Bodoni Moda, Playfair Display (normal weights) + Jost or Manrope.

## 8. Playful Bold

**Feels like:** a great picture book, a board game box. Chunky, colourful, clear.

```css
:root {
  --bg: #fff6e5; --surface: #ffffff; --ink: #1c1b22; --muted: #57534e;
  --line: #1c1b22;
  --red: #ff5b39; --blue: #1a5fe0; --green: #13a86b; --yellow: #ffc53a; /* fills; text on them: ink (red, green, yellow) or white (blue) */
  --accent: #1a5fe0; --accent-ink: #ffffff;
  --font-display: ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT Bold', Calibri, sans-serif;
  --font-text: Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', sans-serif;
  --radius: 14px; --border: 3px solid #1c1b22; --shadow: 4px 4px 0 #1c1b22; --section-y: 96px;
}
```

- **Type:** rounded display 800 at 40–64px; body 18px / 1.6.
- **Layout:** big shapes in the brand colours, thick outlines, chunky buttons with hard shadows; one colour per section rather than all colours everywhere.
- **Signature ideas:** illustrated characters or objects from the product drawn in SVG; a step-by-step that looks like a game board.
- **Never:** thin grey text, tiny type, gradient text.
- **Web fonts:** Nunito (800) + Nunito Sans, Baloo 2, Fredoka.

## 9. Cinematic Dark

**Feels like:** a film title sequence, a game's launch trailer. Atmosphere first, then information.

```css
:root {
  --bg: #0c0b0d; --surface: #151317; --ink: #f1ede6; --muted: #a8a197;
  --line: #2a272c; --accent: #e2582c; --accent-ink: #0c0b0d;
  --font-display: Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif;
  --font-text: system-ui, 'Segoe UI', Roboto, sans-serif;
  --radius: 4px; --section-y: 120px;
}
```

- **Type:** condensed display 600–700, 48–96px, ≤ 3 lines; body 17px on dark needs `--ink` near-white and `--muted` ≥ #a0a0a0.
- **Layout:** a full-bleed scene in the hero drawn with SVG/CSS (ridgelines, city, stage) that shows *this* world; light only where it is a light source in the scene (a horizon, a lamp), not a decorative blob.
- **Signature ideas:** a scene that tells the premise in one look; a trailer frame; a map of the world; character or faction cards with real names and stats.
- **Never:** purple/blue glow blobs, grey-on-black body text, tiny captions.
- **Web fonts:** Big Shoulders Display, Oswald, Saira Condensed + Inter or Source Sans 3.

## 10. Product UI (app screens, dashboards)

**Feels like:** a well-made tool you use every day: calm surfaces, strong content, nothing decorative.

```css
:root {
  --bg: #f7f7f5; --surface: #ffffff; --ink: #17181a; --muted: #5c5f66;
  --line: #e4e4e1; --accent: #0e7c66; --accent-ink: #ffffff;
  --danger: #b42318; --warning: #b54708; --success: #067647;
  --font-text: system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
  --radius: 8px; --radius-sm: 4px;
}
```

- **Type:** 14–15px base for dense UI (13px floor for table meta), 20–28px page titles, `tabular-nums` for all numbers.
- **Layout:** start from the user's main task, not a grid of stat cards. Tables and lists for records, one focal chart, filters that look like controls. Same nav on every screen.
- **More rules:** `references/ui-screens.md`.
- **Never:** left rail + four identical KPI cards + indigo by default; charts without labelled axes; fake data that contradicts itself.

---

## Chinese and other CJK pages

- Stacks: sans `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Source Han Sans SC', sans-serif`; serif `'Songti SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'SimSun', serif`. Put the Latin family first only if you want a different Latin design.
- Body 16–17px, line-height 1.7–1.9, 30–40 characters per line (`max-width: 38em`).
- No italics on Chinese text (there is no true italic), no letter-spacing on body text, no all-caps tricks.
- Use full-width punctuation (，。：；？！) in Chinese sentences; add a space between Chinese and Latin words/numbers.
- Weight contrast reads weaker in CJK fonts: separate heading levels by size and space, not only by weight.
