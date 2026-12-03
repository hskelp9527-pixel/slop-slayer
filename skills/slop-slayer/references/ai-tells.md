# AI tells

Patterns that professional designers name as "AI-looking" and that appear far more often on model-made pages than on human-made ones. Sources: Contra Labs' Frontier Design Benchmark slop list (35 designers, 4,311 votes) and their landing-page studies (2026). Numbers are from those studies.

Why they matter: in the same studies a "generic feel" flag cost a page its client-ready rating as often as a blocker bug. Each pattern alone is small. Together they make the page look like every other generated page, and that is what designers refuse to ship.

How to use this file: find the rule ID from the audit report, read **Replace with**, apply one option, re-run the audit. Do not swap one tell for another (e.g. removing eyebrow labels and adding numbered sections).

---

## G1 Eyebrow labels

**Looks like:** a short line of small, spaced-out capitals above a heading that repeats what the heading says: `FEATURES` / "Everything you need".
**Evidence:** 93% of AI pages do it on at least half their sections, 11% of human pages. A designer: "They keep using tiny, spaced out uppercase labels above headings, even when the heading already tells me what the section is."
**Detect:** small (≤14px), uppercase or letter-spaced text directly before an H2, on ≥ 40% of sections.
**Replace with:**
- Delete it. Make the heading carry the meaning: "Every file is copied to a second region every 15 minutes" instead of `FEATURES` + "Everything you need".
- If navigation context is truly needed, use a breadcrumb or the nav's active state, not a label per section.
- Keep a label only where it adds information the heading doesn't (a date, a location, a price), and set it in normal case at 14px.

```css
/* delete */
.eyebrow { display: none; }
```

## G2 Numbered sections

**Looks like:** `01 — Features`, `02 — How it works`.
**Evidence:** no human-made page in the training set or in the human golden designs numbered its sections; 17% of AI pages did.
**Replace with:** remove the numbers. Keep numbers only for things whose order the reader must follow (steps of a process, a ranked list, a catalogue with real item numbers).

## G3 Accent word in the headline

**Looks like:** "The calm workspace for teams that *ship*", one word in italic serif, gradient, a different colour or a highlighted background.
**Evidence:** a winning page was praised for having "no AI patterns like italicized type in the title, blue highlighted spans in titles". Some models do it on half their pages; no human golden design did.
**Replace with:** one style for the whole headline. If a word needs weight, choose a stronger word, or put the key claim in the first three words.

```html
<!-- before --> <h1>The calm workspace for teams that <em>ship</em></h1>
<!-- after  --> <h1>One shared list for the week, in the order your team works.</h1>
```

## G4 Glow blobs

**Looks like:** large blurred colour circles behind the hero (`filter: blur(80px)` on gradient discs).
**Replace with:**
- Nothing: a flat `--bg` colour field is calm and confident.
- A real visual of the product or subject drawn with HTML/SVG.
- A texture from the brand's world (paper grain via a tiny repeating SVG, a grid for a technical brand, a map for a travel brand).
- A light source only if it exists in the scene (a sunset horizon in a game world).

## G5 Arrows everywhere

**Looks like:** `Get started →`, `Learn more →`, `See how it works →` on every button and link. Model families even have signature arrows (→ vs ↗).
**Replace with:** plain verbs. Keep an arrow only where it carries meaning: an external link (↗), a "next step" in a sequence, a carousel control.

## G6 Everything in cards

**Looks like:** nearly every content group in its own bordered or tinted rounded box: features, steps, stats, testimonials, FAQ.
**Evidence:** one model family did this on 97% of its pages; designers call it the signature of generated layouts.
**Replace with (pick by content):**
- Features → a two-column list with a strong first sentence per item, separated by space or a hairline.
- Steps → a numbered sequence on a line or timeline (numbers are fine here: order matters).
- Comparison → a table.
- Quotes → large type with attribution, no box.
- FAQ → a plain list of questions with hairline dividers.
- Keep cards for genuinely separate objects: products, plans, articles.

```css
/* a hairline list instead of cards */
.features { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 48px; }
.features > div { padding: 24px 0; border-top: 1px solid var(--line); }
```

## G7 Slogan headings

**Looks like:** two or three short parallel phrases: "Less paperwork. More possibility." "Plan less. Serve more."
**Evidence:** one model wrote headings like this on 55% of its pages (4% for others), and its body copy "stops at the benefit and doesn't say how the product works" (68% vs 11%).
**Replace with:** a heading that states a specific fact about this product, and body copy that says how it works.
- "Less paperwork. More possibility." → "Photograph a receipt. The expense line fills itself in."

## G8 Em dashes

**Looks like:** "Sous brings it together — seamlessly — in one place."
**Evidence:** designers independently called em dashes "a dead giveaway for AI writing".
**Replace with:** a full stop, a comma, a colon or parentheses. Rewrite the sentence shorter.

## G9 Default indigo / violet

**Looks like:** `#6366f1`, `#4f46e5`, `#7c3aed`, `#8b5cf6`, `#a855f7` as the accent, often as a gradient. "The same indigo accent that's become the unofficial flag of AI-generated interfaces."
**Replace with:** a colour from the brand's world (a material, a place, a product, an era), from `references/directions.md`, checked for contrast. Keep indigo only if the brand already owns it.

## G10 Gradient text

**Looks like:** `background-clip: text` with a two-colour gradient on headline words or big numbers.
**Replace with:** solid `--ink` or `--accent`. Emphasis comes from size, weight and placement.

## G11 Icon tiles and emoji icons

**Looks like:** three feature cards, each starting with an emoji or a generic icon in a pale rounded square.
**Replace with:**
- A specific visual per item that shows the thing (a tiny schedule, a text message, a chart with real numbers).
- Or one consistent SVG line-icon set (same stroke width, same size, no background tile).
- Or no icons: a strong first sentence is enough.

## G12 Everything centred

**Looks like:** every section heading and paragraph centred.
**Evidence:** one model centred all section headings on 44% of its pages; across other labs, 1%.
**Replace with:** left-align sections to the shared container edge. Centre only short statements: the hero (sometimes) and the final call to action.

## G13 Placeholder visual

**Looks like:** a "product screenshot" made of grey/purple bars and empty boxes; imagery that "reads as placeholder no matter which model produced it".
**Replace with:** build the real interface fragment in HTML with real content.

```html
<!-- An invoice list, not bars -->
<table class="invoices">
  <tr><th>Client</th><th>Due</th><th>Amount</th><th>Status</th></tr>
  <tr><td>Harbor Bindery</td><td>12 Mar</td><td>£1,240.00</td><td>Paid</td></tr>
  <tr><td>Okafor &amp; Daughters</td><td>19 Mar</td><td>£860.00</td><td class="late">3 days late</td></tr>
</table>
```

## G14 Generic social proof

**Looks like:** "Trusted by 10,000+ teams", a row of grey invented logos, "98% customer satisfaction", "24/7 support", five-star cards with initials avatars and quotes like "a total game-changer".
**Replace with:** only proof the brief gives you (names, numbers, quotes). Otherwise remove the section, or replace it with a concrete demonstration (a worked example with real numbers from the product's own logic: "A 3-person studio sending 20 invoices a month pays £0 in fees").

## G15 Buzzwords

**Looks like:** seamless, empower, unlock, supercharge, elevate, revolutionize, game-changer, cutting-edge, all-in-one, effortless, robust, leverage, streamline, "the future of", "take X to the next level".
**Replace with:** the fact the word was hiding. "Seamless backups" → "Copies every file to a second region every 15 minutes". Use the audience's own words (from the brief).

## G16 Tilted cards

**Looks like:** cards, phones and stickers rotated a few degrees for "energy".
**Replace with:** straight. Rotate only when the object would be rotated in real life and the brand is playful (a sticker on a zine).

## G17 Glassmorphism

**Looks like:** frosted translucent panels with `backdrop-filter: blur()`.
**Replace with:** solid `--surface` panels with a hairline border, or no panel.

## G18 Spec-sheet dressing

**Looks like:** ordinary marketing sections dressed up as technical readouts: "STATUS: LIVE", "FIG. 02", "SYS-04", stacked tiny mono labels under headings.
**Replace with:** keep a label only if it shows a real value the reader needs.

## G19 Sidebar + card-grid dashboard

**Looks like:** the default app shell: left sidebar, a row of four identical KPI cards, a big chart, indigo accent. Designers call it "product slop".
**Replace with:** see `references/ui-screens.md`: start from the main task, show the records (table/list), make one number or chart the focus.

---

## G20 Preset palette copied unchanged

**Looks like:** the page uses one of the palettes in `directions.md` exactly as published: same background, same text colour, same accent.
**Why it matters:** this skill's own presets become the next generic look if every model copies them. In testing, two different models given the same brief both picked the same direction and the same hex values, and handed back near-identical pages. Contra's research names exactly this failure: models converge on safe defaults, and "same brief, same-looking output" is what makes work unusable for professionals.
**Detect:** background, body text and a recurring accent all within a small perceptual distance (ΔE) of a published preset.
**Replace with:** the departures in "How to choose": move the accent toward your brand-world object (a visible change, then re-check contrast), switch to palette B or C and adjust it, change the type pairing and the hero composition. If the client or the brief fixes these exact colours, say so and ignore the finding.

## Also watch (not measured by the script, flagged by designers)

- Everything symmetrical and evenly weighted, no focal point: decide what each screen-height is about.
- Hero = headline + two buttons + a screenshot, centred, every time: try text and visual composed together (overlap, crop, side by side).
- The same three-column rhythm for every section.
- Long pages that repeat the same point; text-heavy pages with "nothing to look at".
- Copy that sounds like any competitor. Run the swap test: replace the brand name; if nothing breaks, rewrite.
