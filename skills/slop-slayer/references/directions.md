# Art directions

Ten directions, each with three palettes, three type pairings and its own moves, plus six hero compositions that work with any of them. That is a few hundred combinations. They are starting points: **a direction copied unchanged is the next generic look**, and the audit flags it (G20).

Every palette below is contrast-checked: ink on background ≥ 7:1, muted text ≥ 4.5:1 on background and surface, accent ≥ 4.5:1 as text (unless marked *fill only*), text on accent ≥ 4.5:1. No accent sits in the default indigo/violet band.

## How to choose (do all five steps, write the answers in the spec)

1. **Brand assets win.** If the brief or the user gives colours, fonts, a logo or reference sites/images, use them. Take from this file only what is missing.
2. **Shortlist two directions** from the table below. One line each: why it fits this audience, what could go wrong.
3. **Pick one, then pick a palette (A, B or C)** that matches the brand-world object you named in the spec (a ticket, a herbarium label, a stage light, a ledger…).
4. **Make at least three departures** from the preset, and list them:
   - **Accent:** move it toward the colour of your brand object. A visible change (not one digit), then re-check contrast with the audit.
   - **Type:** choose one of the direction's three pairings (or a web font from its list) and say why it fits.
   - **Composition:** choose a hero composition (H1–H6 below) for a reason drawn from the brief.
   - **Signature element:** one thing from the brand's own world that no other product would have.
5. **Record it** in section 2 of the spec. Two pages built from the same brief by different models should not end up with the same palette and layout.

| The brand is mostly… | Start with | Also consider |
|---|---|---|
| Food, drink, hospitality, local shop, handmade, family business | 3 Warm Craft | 1 Editorial, 8 Playful Bold |
| Publishing, culture, journalism, premium services, newsletter, studio | 1 Editorial | 7 Luxury Minimal |
| B2B, finance, infrastructure, consulting, logistics, data | 2 Swiss | 4 Technical |
| Developer tool, security, AI infra, API, CLI | 4 Technical | 2 Swiss |
| Music, fashion, events, youth culture, art | 5 Brutalist Zine | 9 Cinematic Dark |
| Health, therapy, care, wellbeing, nonprofit | 6 Calm Care | 1 Editorial |
| Premium product, jewellery, hotel, architecture | 7 Luxury Minimal | 1 Editorial |
| Kids, learning, consumer app, games for families | 8 Playful Bold | 3 Warm Craft |
| Games, film, nightlife, artists | 9 Cinematic Dark | 5 Brutalist Zine |
| Dashboard, admin, internal tool, app screens | 10 Product UI | 2 Swiss |

Rules for every direction:

- One accent, on roughly 5–10% of the page: links, the primary button, one highlight.
- Motion: 150–250ms `ease-out` on hover/focus only, no bounce, nothing animates on load, wrapped in `@media (prefers-reduced-motion: no-preference)`.
- To use palette B or C, keep the direction's token block and replace only the colour lines.

---

## Hero compositions

Choose one per page. Each fixes a different relationship between words and the visual.

| | Composition | Use when | Layout |
|---|---|---|---|
| H1 | **Split** | The product is a screen or object that explains itself | Text left (5–6 columns), live visual right (6–7 columns), both in the first screen |
| H2 | **Stacked header** | The headline is short and the visual needs full width (tables, rotas, maps) | Headline row; intro + actions row in two columns; full-width visual starting above the fold |
| H3 | **Overlap / crop** | A physical product or photo carries the brand | Product image cropped boldly and overlapping the headline area; headline and product composed as one image |
| H4 | **Object-first** | The signature object *is* the message (a ticket, a label, a record sleeve) | One large object centred or offset; headline set on or beside it like a caption |
| H5 | **Index** | The value is information: prices, specs, schedules, data | A table or list is the hero; the headline is its title |
| H6 | **Full-bleed scene** | Atmosphere sells it (games, film, travel, events) | A drawn scene (SVG/CSS) fills the first screen; headline and call to action sit in a calm area of it |

The H1–H6 labels are only for your spec. Never print them on the page.

---

## Font stacks (installed on common systems, work offline)

Adapted from Modern Font Stacks (CC0). Refer to them by name in the pairings below.

```css
/* Transitional */      Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif
/* Old Style */          'Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', P052, serif
/* Didone */             Didot, 'Bodoni MT', 'Noto Serif Display', 'URW Palladio L', P052, Sylfaen, serif
/* Antique */            Superclarendon, 'Bookman Old Style', 'URW Bookman', 'URW Bookman L', 'Georgia Pro', Georgia, serif
/* Slab */               Rockwell, 'Rockwell Nova', 'Roboto Slab', 'DejaVu Serif', 'Sitka Small', serif
/* Humanist */           Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif
/* Classical Humanist */ Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif
/* Geometric Humanist */ Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif
/* Neo-grotesque */      'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Arial, sans-serif
/* Industrial */         Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif-condensed, sans-serif
/* Rounded */            ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT Bold', Calibri, sans-serif
/* Mono */               ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace
/* Mono slab */          'Nimbus Mono PS', 'Courier New', monospace
/* System UI */          system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif
```

---

## 1. Editorial

**Feels like:** a well-made magazine or a university press. Confident type, reading comfort, rules instead of boxes.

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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A University press | `#f6f3ec` | `#fffdf8` | `#1b1a17` | `#5d584e` | `#dcd5c6` | `#8f2d1f` | `#ffffff` |
| B Newsprint and blue pencil | `#f2f1ee` | `#fbfbf9` | `#161616` | `#575757` | `#d6d4cf` | `#1d4e89` | `#ffffff` |
| C Gallery catalogue (dark) | `#151413` | `#1e1c1a` | `#efe9df` | `#b3aa9b` | `#3a3631` | `#d9a05b` | `#151413` |

- **Type pairings:** (a) Old Style display + Transitional text, UI bits in System UI; (b) Didone display + Humanist text; (c) Transitional display + Neo-grotesque text. Display 44–64px, 400–600, line-height 1.05; serif body 18px / 1.65.
- **Moves:** asymmetric 12-column grid, headline across 8 columns, text 6–7; left-aligned; 1px rules between sections; captions under visuals. Compositions that suit: H2, H3, H4.
- **Signature ideas:** a contents list with page numbers; pull quotes; a dateline; footnote-style references; a masthead.
- **Never:** everything centred, cards, an italic accent word inside a headline.
- **Web fonts:** Newsreader, Source Serif 4, Literata; Inter Tight or Public Sans for UI.

## 2. Swiss

**Feels like:** a timetable, an annual report, a good airport sign. Strict grid, big numbers, one signal colour.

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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Signal red | `#ffffff` | `#f4f4f2` | `#0f0f0f` | `#545454` | `#dadada` | `#d7261e` | `#ffffff` |
| B Transit yellow (*fill only*) | `#f7f6f2` | `#ffffff` | `#111111` | `#535353` | `#d9d7d0` | `#ffcc00` | `#111111` |
| C Blueprint | `#eef2f6` | `#ffffff` | `#0e1a2b` | `#4b5767` | `#cdd6e1` | `#0b5cad` | `#ffffff` |

- **Type pairings:** (a) Neo-grotesque only; (b) Industrial display + Neo-grotesque text; (c) Neo-grotesque + Mono for figures and labels. Headings 700, `letter-spacing: -0.02em`, 40–72px; body 17px / 1.55; `font-variant-numeric: tabular-nums`.
- **Moves:** visible 12-column grid, flush-left, ragged-right; content hangs from a strong top-left; tables instead of card grids; hairline rules. With palette B links are ink and underlined; yellow is only a fill (bars, highlights, the primary button with black text). Compositions: H5, H1, H2.
- **Signature ideas:** a data table as the hero; oversized figures with tiny precise labels; a single accent rule or dot marking "now".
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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Butcher paper and brick | `#f4eee3` | `#fbf7ef` | `#231f1a` | `#645b50` | `#dccfba` | `#a63a24` | `#ffffff` |
| B Enamel sign | `#f3efe4` | `#fffaf0` | `#1b2433` | `#4f5866` | `#d8d2c2` | `#1d6a4e` | `#ffffff` |
| C Chalkboard and mustard (dark) | `#23282a` | `#2c3234` | `#f2eee6` | `#b9b6ad` | `#444b4e` | `#e3b23c` | `#23282a` |

- **Type pairings:** (a) Slab display + Humanist text; (b) Antique display + Humanist text; (c) Old Style display + Humanist text, Mono slab for tickets and prices. Headings 600–700 at 36–60px; body 17px / 1.6.
- **Moves:** sturdy, left-aligned, generous. One or two surfaces that look like real objects (a ticket, a label, a menu board), not generic cards. Compositions: H4, H2, H3.
- **Signature ideas:** a ticket or receipt with a torn edge and real items; a stamped label; a handwritten-style annotation in SVG; a menu-board price list; a chalkboard specials panel.
- **Never:** pastel gradients, glassmorphism, pill buttons, SaaS icon tiles.
- **Web fonts:** Zilla Slab, Young Serif, Fraunces (no italic accent words) + Work Sans or Source Sans 3.

## 4. Technical

**Feels like:** a well-kept terminal, a spec sheet, an engineering notebook. Precise, quiet, real data.

```css
:root {
  --bg: #0f1311; --surface: #161b19; --ink: #e6ebe8; --muted: #9aa69f;
  --line: #28302c; --accent: #63d69a; --accent-ink: #0b1a12;
  --font-display: Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', 'Nimbus Sans Narrow', sans-serif;
  --font-text: system-ui, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace;
  --radius: 6px; --section-y: 96px;
}
```

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Terminal (dark) | `#0f1311` | `#161b19` | `#e6ebe8` | `#9aa69f` | `#28302c` | `#63d69a` | `#0b1a12` |
| B Lab notebook | `#f6f7f5` | `#ffffff` | `#101412` | `#4f5a54` | `#dde2de` | `#1f7a4c` | `#ffffff` |
| C Amber phosphor (dark) | `#120f0a` | `#1b1710` | `#f3e9d2` | `#b5a88c` | `#332c20` | `#ffb000` | `#120f0a` |

- **Type pairings:** (a) Industrial display + System UI text + Mono; (b) Mono display + Neo-grotesque text; (c) Neo-grotesque display and text + Mono. Headings 600, 36–56px; body 16–17px; mono only where it carries data.
- **Moves:** the hero is a real terminal session or code block whose commands match the product; diagrams in SVG with labelled parts; comparison tables. Compositions: H1, H5, H4.
- **Signature ideas:** a CLI session with real output; an architecture diagram; a changelog with dates; keyboard shortcuts drawn as keys.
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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Orange on newsprint (*fill only*) | `#f1efe9` | `#ffffff` | `#000000` | `#3d3d3d` | `#000000` | `#ff4d00` | `#000000` |
| B Riso pink (*fill only*) | `#fdf6f2` | `#ffffff` | `#121212` | `#3f3f3f` | `#121212` | `#ff48b0` | `#121212` |
| C Acid on black (dark) | `#0b0b0b` | `#161616` | `#f4f4f0` | `#bdbdb6` | `#f4f4f0` | `#d4ff00` | `#0b0b0b` |

- **Type pairings:** (a) Arial Black/Impact display + Neo-grotesque text + Mono slab; (b) Mono slab for everything, sizes doing the work; (c) Industrial display set in uppercase + Neo-grotesque text. H1 56–120px but still ≤ 3 lines.
- **Moves:** thick borders, hard offset shadows, blocks that butt against each other, a strict visible grid. With *fill only* palettes the accent is a background, never text colour. Compositions: H4, H6, H5.
- **Signature ideas:** a tracklist or lineup set like a poster; ticket stubs; stickers that are real objects from the brand.
- **Never:** soft shadows, gradients, rounded corners, pastel.
- **Web fonts:** Archivo Black, Anton, Bricolage Grotesque.

## 6. Calm Care

**Feels like:** a good clinic leaflet, a thoughtful charity report. Plain, warm, unhurried, trustworthy.

```css
:root {
  --bg: #f5f4ef; --surface: #ffffff; --ink: #1e2a26; --muted: #56625d;
  --line: #dfe1da; --accent: #2e6b57; --accent-ink: #ffffff;
  --font-display: Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif;
  --font-text: Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif;
  --radius: 10px; --section-y: 104px;
}
```

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Clinic green | `#f5f4ef` | `#ffffff` | `#1e2a26` | `#56625d` | `#dfe1da` | `#2e6b57` | `#ffffff` |
| B Linen and clay | `#f7f2ec` | `#fffdf9` | `#2a211c` | `#66584e` | `#e6dbcf` | `#9c4f35` | `#ffffff` |
| C Sea and sand | `#f2f5f5` | `#ffffff` | `#15292e` | `#4c5f63` | `#d6e0e1` | `#1f6f7a` | `#ffffff` |

- **Type pairings:** (a) Classical Humanist display + Humanist text; (b) Transitional display + Humanist text; (c) Rounded display + Humanist text. Headings 500–600 at 34–52px; body 18px / 1.7 (readers may be stressed or older).
- **Moves:** one clear reading column; facts in short lists; honest limits stated plainly (when not to use the service, prices, waiting times). Compositions: H2, H1, H4.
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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Gallery wall | `#f4f1ec` | `#faf8f4` | `#141312` | `#625d55` | `#d8d2c8` | `#141312` | `#f4f1ec` |
| B Night (dark) | `#0e0e0d` | `#161615` | `#efece6` | `#a9a49b` | `#2b2a27` | `#efece6` | `#0e0e0d` |
| C Bone and oxblood | `#efe9df` | `#f7f3ec` | `#191614` | `#5f5850` | `#d5ccbf` | `#5b1a1f` | `#f7f3ec` |

- **Type pairings:** (a) Didone display + Neo-grotesque text; (b) Old Style display and text; (c) Neo-grotesque only, light weights large, regular weights small. Display 48–88px, weight 400, line-height 1.0; body 16px / 1.7, never light grey.
- **Moves:** product as the hero, cropped boldly, headline and product composed together; very few sections; generous space. Compositions: H3, H4, H6.
- **Signature ideas:** catalogue numbering on products (one place where numbers make sense); material swatches; one detail drawn large.
- **Never:** glow, gradients, many colours, badges, emoji.
- **Web fonts:** Bodoni Moda, Playfair Display (regular weights) + Jost or Manrope.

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

| Palette | bg | surface | ink | muted | line | accent | accent-ink | fills |
|---|---|---|---|---|---|---|---|---|
| A Primary blocks | `#fff6e5` | `#ffffff` | `#1c1b22` | `#57534e` | `#1c1b22` | `#1a5fe0` | `#ffffff` | `#ff5b39` `#13a86b` `#ffc53a` |
| B Sherbet | `#fff1f4` | `#ffffff` | `#22152a` | `#5a4a5e` | `#22152a` | `#b3174f` | `#ffffff` | `#ff7aa8` `#7fd3c0` `#ffd25e` |
| C Forest camp | `#f4f1e4` | `#ffffff` | `#1d2418` | `#505843` | `#1d2418` | `#2f6b2b` | `#ffffff` | `#e9612b` `#f2c14e` `#4f8fbf` |

- **Type pairings:** (a) Rounded display 800 + Humanist text; (b) Slab display 700 + Rounded text; (c) Antique display + Humanist text. Display 40–64px; body 18px / 1.6. Put ink text on the light fills.
- **Moves:** big shapes in the fill colours, thick outlines, chunky buttons with hard shadows; one fill colour per section rather than all of them everywhere. Compositions: H4, H6, H1.
- **Signature ideas:** characters or objects from the product drawn in SVG; a step-by-step that looks like a game board.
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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Ember | `#0c0b0d` | `#151317` | `#f1ede6` | `#a8a197` | `#2a272c` | `#e2582c` | `#0c0b0d` |
| B Night harbour teal | `#071012` | `#0e1a1d` | `#e9f4f2` | `#9fb4b1` | `#1d2e31` | `#2fd1c5` | `#071012` |
| C Desert dusk | `#140d0b` | `#1d1411` | `#f6e7d8` | `#bfa794` | `#3a2a22` | `#f08a4b` | `#140d0b` |

- **Type pairings:** (a) Industrial display + System UI text; (b) Didone display + Humanist text; (c) Mono display (game UI feel) + Neo-grotesque text. Display 48–96px, ≤ 3 lines; body 17px.
- **Moves:** a full-bleed scene drawn with SVG/CSS (ridgelines, city, stage) that shows *this* world; light only where it is a light source in the scene. Compositions: H6, H3, H4.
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

| Palette | bg | surface | ink | muted | line | accent | accent-ink |
|---|---|---|---|---|---|---|---|
| A Teal | `#f7f7f5` | `#ffffff` | `#17181a` | `#5c5f66` | `#e4e4e1` | `#0e7c66` | `#ffffff` |
| B Graphite and amber (dark) | `#121315` | `#1a1b1e` | `#ececee` | `#a1a3a9` | `#2b2d31` | `#f0a030` | `#121315` |
| C Paper and ink blue | `#fafaf8` | `#ffffff` | `#1a1d21` | `#5d636b` | `#e3e4e1` | `#1d5fbf` | `#ffffff` |

- **Type pairings:** (a) System UI; (b) Humanist for UI; (c) Neo-grotesque with Mono for IDs and numbers. 14–15px base for dense UI (13px floor for table meta), 20–28px page titles, `tabular-nums` for all numbers. On palette B use `--danger: #ff7a70; --warning: #f0a030; --success: #4cc38a`.
- **Moves:** start from the user's main task, not a grid of stat cards; tables and lists for records; one focal chart; filters that look like controls; the same nav on every screen. More: `ui-screens.md`.
- **Never:** left rail + four identical KPI cards + indigo by default; charts without labelled axes; fake data that contradicts itself.

---

## Chinese and other CJK pages

- Stacks: sans `'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Source Han Sans SC', sans-serif`; serif `'Songti SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'SimSun', serif`. Put a Latin family first only if you want a different Latin design.
- Body 16–17px, line-height 1.7–1.9, 30–40 characters per line (`max-width: 38em`).
- No italics on Chinese text (there is no true italic), no letter-spacing on body text, no all-caps tricks.
- Full-width punctuation (，。：；？！) in Chinese sentences; a space between Chinese and Latin words or numbers.
- Weight contrast reads weaker in CJK fonts: separate heading levels by size and space, not only by weight.
