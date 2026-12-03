# Design spec template

Fill **every** field before writing code. A blank field is a decision you hand back to the model's defaults, and defaults are what make pages look generic. Keep the finished spec next to the page (e.g. `SPEC.md`) and build only from it.

The worked example in the right column is for a fictional field-research app, "Fieldnote". Replace all of it.

---

## 1. Brief in five lines

| Field | Your answer | Example |
|---|---|---|
| Audience (their words) | | Ecologists and grad students who log plant and bird sightings in the field, often offline, often in the rain |
| The one goal | | Download the app (secondary: read the methods page) |
| Must-haves (checklist) | | Offline sync; GPS + photo per record; species autocomplete; CSV export; £0 for students, £6/month pro; FAQ: data ownership, offline limits |
| Brand: 3 adjectives + "not this" | | Precise, outdoorsy, calm. Not a fitness app, not a SaaS dashboard |
| Hard constraints | | Single HTML file, no external images, works at 360px, WCAG AA |

## 2. Direction

Follow "How to choose" in `directions.md`. The goal is a look that fits *this* brand, not the first preset that matches its category.

| Field | Your answer | Example |
|---|---|---|
| Brand assets given? (colours, fonts, logo, references) | | None. Use a direction |
| Shortlist: two directions, why each fits, what could go wrong | | 4 Technical: they trust data sheets; risk: cold. 1 Editorial: field notes feel; risk: too literary |
| Chosen direction + palette (A/B/C) | | 4 Technical, palette B Lab notebook |
| Brand-world object | | A herbarium specimen label |
| Reference (real things, not websites) | | Rite-in-the-Rain notebooks, Ordnance Survey maps, herbarium labels |
| Departure 1 · accent | | Preset `#1f7a4c` → moss `#2f5d3a`, taken from pressed-plant green (6.8:1 on bg) |
| Departure 2 · type pairing | | Pairing (b) changed: Transitional serif headings (Charter) for the notebook feel, System UI text, Mono for coordinates |
| Departure 3 · hero composition (H1–H6) | | H4 object-first: one large specimen-label record card, headline beside it |
| Signature element | | Records styled as herbarium labels: ruled box, mono field names, specimen number |
| Mood → constraints | | "Calm, precise" → off-white paper, one dark green, hairline rules, no shadows, no gradients, no rounded pills, no emoji |

## 3. Colour (roles, not just swatches)

State which colour is the page background. Check every text/background pair is ≥ 4.5:1 (≥ 3:1 for 24px+ text).

| Role | Hex | Example | Used for |
|---|---|---|---|
| `--bg` page background | | `#f3f1ea` | page |
| `--surface` raised areas | | `#fbfaf6` | tables, the app mock |
| `--ink` main text | | `#1c211d` | body, headings |
| `--muted` secondary text | | `#56605a` (5.8:1 on bg) | captions, meta |
| `--line` hairlines/borders | | `#d6d3c8` | rules, table lines |
| `--accent` one brand colour | | `#2f5d3a` (6.8:1 on bg) | links, primary button |
| `--accent-ink` text on accent | | `#ffffff` | button labels |
| Extra (only if needed) | | `#b8860b` for "unverified" tags, never for text | data states |

## 4. Type

| Field | Your answer | Example |
|---|---|---|
| Display family (headings) | | `Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif` |
| Text family (everything else) | | `system-ui, 'Segoe UI', Roboto, sans-serif` |
| Mono (data, code, labels) | | `ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace` |
| Weights used (2–3) | | 400, 600 |
| Size scale (6–8 steps) | | 14 / 16 / 18 / 22 / 28 / 38 / 52 |
| H1 size + line-height | | `clamp(36px, 5vw, 52px)` / 1.08, max 2 lines |
| H2 / H3 | | 28px / 1.2, 20px / 1.3 |
| Body size / line-height / measure | | 17px / 1.6 / `max-width: 64ch` |
| Small text floor | | 14px (13px only for table meta) |
| Case & tracking rules | | Sentence case everywhere; no letter-spaced caps labels |

## 5. Space, grid, shape

| Field | Your answer | Example |
|---|---|---|
| Container max-width + side padding | | 1120px, padding 24px (16px on phones) |
| Grid | | 12 columns, 24px gutters; text blocks span 7, visuals span 5 |
| Spacing scale | | 4, 8, 12, 16, 24, 32, 48, 64, 96 |
| Section spacing token | | `--section-y: 96px` (64px under 768px) |
| Corner radii (2–3) | | 2px (inputs, tags), 8px (app mock) |
| Borders & shadows | | 1px `--line`; no shadows |
| Buttons (exactly 3 styles) | | Primary: accent fill, 44px tall, radius 2px. Secondary: 1px ink outline. Tertiary: underlined text link |
| Motion | | 150–200ms ease-out on hover/focus only; nothing animates on load; respect `prefers-reduced-motion` |

## 6. Page skeleton

One row per section, in order. Every section has one job. Cut any section whose job repeats another.

| # | Section | Job (one sentence) | Content (real) | Visual |
|---|---|---|---|---|
| 1 | Hero | Say what it is, for whom, and show it | H1: "Field records that survive the field." Sub: offline, GPS, photos, export. Primary: Download. Secondary: How syncing works | The app's record screen drawn in HTML with a real sighting: *Primula vulgaris*, 51.4769° N, 3 photos, synced 14:02 |
| 2 | How a record works | Explain the core flow | 3 steps with real values | Annotated record card |
| 3 | Offline sync | Prove the hardest promise | What happens with no signal, in numbers | Timeline of one day offline |
| 4 | Export | Show data ownership | CSV columns listed | A real CSV snippet in mono |
| 5 | Pricing | Two plans exactly as briefed | £0 students / £6 pro | Simple two-column table |
| 6 | FAQ | Answer the briefed questions | Data ownership, offline limits | Plain list |
| 7 | Footer | Contact, legal | | |

## 7. Signature and proof

| Field | Your answer | Example |
|---|---|---|
| Signature element (from the brand's world) | | Herbarium-label styling for record cards: thin ruled box, mono field names, specimen number |
| Visual that explains how it works | | Sync timeline: 07:10 record (no signal) → 12:40 still queued → 18:05 back in range, 23 records synced |
| Real proof available? | | None in brief → no testimonials, no logos, no stats |

## 8. Hard "no" list

Copy the AI-tell list from `SKILL.md` and add brand-specific ones.

Example: no eyebrow labels, no numbered sections, no italic accent words, no glow, no arrows on buttons, no cards for everything, no slogans, no em dashes, no indigo/violet, no emoji icons, no stock "Trusted by" bar, no leaf illustrations (too obvious for nature), no camouflage patterns.

## 9. Done checklist

- [ ] Every must-have from section 1 has a place in the skeleton.
- [ ] Three departures from the preset are written down in section 2, and the palette is not a preset copied unchanged.
- [ ] Every number, date and total that appears more than once agrees everywhere (dates match their weekdays; parts add up to totals).
- [ ] Every colour pair checked for contrast.
- [ ] Sizes, weights, radii, spacing all come from the lists above.
- [ ] Signature element and explanatory visual use real content.
- [ ] Audit gate passes (`scripts/audit.mjs`).
