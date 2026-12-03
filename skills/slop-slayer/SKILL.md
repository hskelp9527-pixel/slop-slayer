---
name: slop-slayer
description: >-
  Make web pages and UI prototypes look designer-made instead of AI-made. Use to build, review,
  critique, fix or polish any HTML/CSS/React landing page, website, app screen, dashboard or UI
  mockup, and before showing a page to a client. Turns design taste into measured checks: a
  zero-dependency audit script renders the page in a real browser and lists every problem with
  severity, location and an exact fix; plus a spec template, art directions, an AI-tell catalogue
  and fix recipes that small models can follow step by step. Triggers: ugly, generic, bland,
  looks AI-generated, AI slop, cramped, messy, make it look better, polish, redesign, design
  review, 审美, 太丑, 不好看, AI味, 优化设计, 设计评审, 改得高级一点.
---

# Slop Slayer

Goal: a page a professional designer would put their name on and show to a client.

Two findings from studies with thousands of professional designer judgments (Contra Labs, 2026) shape every step:

1. **Holistic taste judgments by models are a coin flip.** The best AI judges agree with a designer panel 54% of the time (a human designer: 74%), and bigger models do not do better. Checking **one concrete criterion at a time** is reliable. So you never ask "is it good?". You measure one thing, fix one thing.
2. **Looking generic is punished as hard as a broken layout.** A "generic feel" flag cost a page its client-ready rating as often as a blocker bug did. Designers forgive a fixable flaw; they do not ship a page that looks like every other AI page.

## Pick the mode

| Situation | Steps |
|---|---|
| Build a new page or screen | 0 → 1 → 2 → 3 → 4 → 5 |
| Improve an existing page | 0 → 3 → 4 → 5 (also do 1 if the report shows AI tells or brand problems) |
| Only asked for a critique | 0 → 3 → write the review (format at the end); do not edit files |

Dashboards, app screens and multi-screen prototypes: also read `references/ui-screens.md`.

## Step 0 — Pin down the brief

Read the request and any brief file. Write five short lines and keep them:

1. **Audience:** who uses this, in their words.
2. **Goal:** the one action the page must drive.
3. **Must-haves:** every section, feature, price, fact the brief names (a checklist).
4. **Brand:** three adjectives + one "not this" (e.g. "precise, outdoorsy, calm; not a fitness app").
5. **Constraints:** devices, accessibility, single file, no external images, etc.

Never invent facts that contradict the brief (prices, plans, numbers, quotes, logos).

## Step 1 — Write a spec before any code

Copy `references/spec-template.md` and fill **every** field. Why: in the studies, the same model doubled its client-ready rate (31% → 72%) when the brief carried a real spec, and gaps in a spec are exactly where models fall back to generic defaults.

Choose the look with **How to choose** in `references/directions.md`:

1. Brand assets from the brief or the user (colours, fonts, logo, references) win. Directions only fill what is missing.
2. Shortlist two directions, one line each on fit and risk. Pick one and a palette (A, B or C).
3. Make **at least three departures** from the preset and write them in the spec: the accent moved toward your brand-world object, a type pairing chosen for a reason, a hero composition (H1–H6), plus a signature element.

A preset copied unchanged is flagged by the audit (G20). Two models given the same brief should not hand back the same page.

- Turn mood words into constraints: "calm, precise" → `background #f3f1ea, ink #1c211d, one green accent #2f5d3a; serif headings; hairline rules, no shadows; 2px corners; no gradients, no glow, no pill buttons`.
- Fix type families, weights **and** a size scale. Say which colour is the page background.
- Plan **one signature element** from the brand's own world (a herbarium label, a terminal, a map, a ledger, a boarding pass) and **one visual that shows how the product works** with real content.
- Any number, date or total you show must agree everywhere it appears (D1 checks dates against weekdays).

## Step 2 — Build from tokens

Put every spec value into CSS variables in `:root` and use only those (start from your direction's token block in `references/directions.md`, with your palette and your departures applied). Follow the **Default rules** below while you build. Write real, specific copy in the brand's voice. Draw visuals with HTML/CSS/SVG that contain real labels, names, numbers and states.

## Step 3 — Audit: measure, don't guess

```bash
node <this-skill-dir>/scripts/audit.mjs <page.html | http://url> --brief <brief file> --out taste-audit
```

Needs Node 20.10+ and any Chrome / Edge / Chromium (found automatically; or pass `--browser <path>`). Takes ~5 s. Read `taste-audit/taste-report.md`: scores, then every finding with **rule ID, severity, where, evidence and fix**. If you can view images, look at `desktop-fold.png` and `mobile-fold.png` too.

No browser or no Node? Use `references/manual-audit.md` and check each item by reading the code.

Then answer the seven **Check by hand** questions at the end of the report in writing, yes/no plus one line each. Each "no" counts as a Major issue.

## Step 4 — Fix in a fixed order

Follow `references/fix-protocol.md`. In short:

1. Save a copy first (`page.before.html`).
2. Order: Blockers → Majors → AI tells → Minors.
3. One finding at a time, smallest change, exact values from the report. Look the rule ID up in `references/fix-recipes.md` (AI tells: `references/ai-tells.md`).
4. Never answer a finding with "redesign everything". Broad rewrites in a fix pass are how working parts get broken.
5. Keep everything that already passes.

## Step 5 — Re-audit, then hand over

Run the audit again. You are done when:

- the gate says **PASS** (0 Blockers, 0 Majors, AI-look ≤ 15),
- every must-have from Step 0 is on the page,
- all seven hand checks are "yes".

Stop after 3 audit rounds. If a finding is a false positive, say so with the reason instead of looping. Tell the user: scores before → after, what changed, anything left and why.

## Default rules

Each rule is measured by the audit; the ID is the rule in the report.

**Type**
- One family for all reading text, two families maximum overall, plus mono for code (T3, T4). 2–3 weights (T9).
- Body 16–18px, line-height 1.5–1.7, 45–75 characters per line (`max-width: 65ch`) (T2, T6, T7).
- Nothing a visitor must read below 12px; labels and captions 13–14px (T1).
- Display headings line-height 1.0–1.15; never leave it unset (T5).
- 6–8 sizes from one scale, e.g. 14 / 16 / 18 / 22 / 28 / 36 / 48 / 64 (T8).
- H1 fits in 2 lines on desktop, 3 at most; use `clamp()` (L1).

**Colour**
- Text contrast ≥ 4.5:1; large text (24px+, or 18.7px+ bold) ≥ 3:1 (C1). Grey text on white no lighter than `#6b6b6b`.
- One accent colour taken from the brand's world, used sparingly. No default indigo/violet (G9), no gradient text (G10).
- Never put light text on a light or busy background (C1, C2).

**Layout**
- One container: same max-width, side padding and left edge for every section (L8).
- One section spacing token, e.g. `--section-y: 96px` (64px on phones) (L5, L6, L7).
- Items in a row share top edges; cards in a row share height and button baseline (L9, L10). Feature a card with colour or a border, never by shifting it down.
- The hero's main visual is visible in the first screen at 1440×900 (L2).
- On a 390px phone: no sideways scroll, nothing cut off, nav collapses, headline + primary button fit in the first screen (R1, R2, I6, L1).

**Components**
- Exactly three button styles: primary, secondary, text link (K2). Every button has hover, active and `:focus-visible` styles (I3, I1).
- Never `outline: none` without a visible replacement (I1).
- Only clickable things get `cursor: pointer` and hover effects (I2). Every link has a real `href` (I4).
- 2–3 corner radii, 0–2 shadows, one border colour (K1, K3, K5). Spacing from a 4/8 px scale (K4).
- Decorations sit behind content, never across text or cards (R4).

**Content**
- Every brief requirement visible; nothing contradicts it.
- Concrete sentences: what it does, for whom, how, with real numbers. No filler words (G15).
- Only real proof: no invented logos, stats, ratings or testimonials (G14).
- Numbers, dates and totals agree everywhere; every metric has context (a target, a comparison or a unit) (D1, hand check 7).
- Short sections; no section over ~150 words without a visual (P3).

## Never, unless the brief explicitly asks for it

Each is a measured AI tell (details and replacements: `references/ai-tells.md`):

1. A small all-caps, letter-spaced label above every heading (G1).
2. Numbered sections: 01 / 02 / 03 (G2).
3. One italic, serif, gradient or highlighted word inside a headline (G3).
4. Blurred colour blobs or a glow behind the hero (G4).
5. An arrow on every button and link (G5).
6. Everything inside bordered or filled cards (G6).
7. Two-or-three-word parallel slogan headings ("Plan less. Ship more.") (G7).
8. Em dashes in the copy (G8).
9. Indigo/violet as the default accent; gradient text and buttons (G9, G10).
10. Emoji or icons in tinted squares as feature icons (G11).
11. Every heading centred (G12).
12. Placeholder visuals: bars and empty boxes pretending to be a product (G13).
13. Invented social proof: "Trusted by 10,000+", "98% satisfaction", 5-star cards (G14).
14. Tilted cards, glassmorphism, fake status labels and readouts (G16–G18).
15. A direction's preset palette copied unchanged (G20).

## Review format (critique mode)

Lead with the two verdicts designers use: **Client-ready? yes/no** and **Looks generic? yes/no**, each with one sentence of reasoning. Then a table, worst first:

| # | Severity | Category | Where | Evidence (measured) | Fix (exact change) |
|---|---|---|---|---|---|

Severity: **Blocker** = can't be shown to a client while it remains; **Major** = needs rework before showing; **Minor** = polish. Categories: Layout/spacing/hierarchy, Typography, Colour & contrast, Copy & content, Interaction & affordances, Rendering & breakage, Brand fit & tone, Polish & consistency, Originality/generic feel. End with the audit scores.

## Files

| File | Read when |
|---|---|
| `references/spec-template.md` | Step 1, always for new work |
| `references/directions.md` | Step 1, choosing a look and copying tokens |
| `references/ai-tells.md` | The report lists G-rules, or the page "looks AI" |
| `references/fix-recipes.md` | Fixing any other rule ID |
| `references/fix-protocol.md` | Step 4, before editing |
| `references/rubric.md` | Writing a critique; understanding the 11 dimensions |
| `references/manual-audit.md` | The script can't run |
| `references/ui-screens.md` | Dashboards, app screens, multi-screen prototypes |
| `scripts/audit.mjs` | Step 3 and Step 5 |
