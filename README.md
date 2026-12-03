# Slop Slayer

**Give any model a designer's eye.** An agent skill plus a zero-dependency audit script that finds what makes AI-built web pages and UI prototypes look AI-built, and tells the model exactly how to fix each thing.

[中文说明](README.zh-CN.md)

```
$ node skills/slop-slayer/scripts/audit.mjs bench/baseline/index.html
Craft 17/100 · AI-look 84/100 · 2 blocker · 25 major · 21 minor · gate FAIL
```

```
🟥 [Blocker] C1 low-contrast-text — Colour & contrast
Evidence: #ffffff on #e9d5ff = 1.36:1 → background → #796f85 — e.g. `div.cta-band > h2` "Plan less. Serve more."

🟧 [Major] L5 unexplained-gap — Layout, spacing & hierarchy
Evidence: Empty space between sections is normally ~195px here, but jumps to 465px.
Where: between #features and #how — #how: margin-top 240px, padding-top 110px
Fix: Use one section spacing token for every section (e.g. --section-y: 96px) and remove one-off margins.

🟧 [Major] G1 eyebrow-labels — Originality / generic feel
Evidence: 6 of 7 section headings have a small all-caps letter-spaced label above them.
In Contra's training set 93% of AI pages do this on half their sections vs 11% of human pages.
```

## Why this works

It is built on public research by [Contra Labs](https://contralabs.com/research), who had professional designers judge AI-made pages: thousands of blind votes, scalar ratings and 1,500+ marked failures. Four findings shape the skill:

1. **Asking a model "is this design good?" is a coin flip.** The best off-the-shelf judges agreed with a designer panel 54% of the time (a single designer: 74%), and bigger models did not help. Checking one concrete criterion at a time is what designers themselves agree on. So the skill never asks for taste in one jump: it measures, one rule at a time.
2. **Looking generic is a dealbreaker.** A "generic feel" flag cost a page its client-ready rating as often as a blocker bug. The skill ships a catalogue of the AI tells designers named, with the measured prevalence and a replacement for each.
3. **The brief sets the ceiling.** A real design spec more than doubled the share of pages designers would show a client (31% → 72%). The skill makes the model fill a spec (type scale, spacing, grid, palette roles, signature element) before writing code.
4. **Most failures are layout, spacing and readability.** Unexplained gaps, grids that don't line up, oversized headlines, faint small text. These are measurable, so the script measures them.

## What's inside

```
skills/slop-slayer/
  SKILL.md                    the workflow: brief → spec → build → audit → fix → re-audit
  scripts/audit.mjs           renders the page in your Chrome/Edge at 1440px and 390px, measures it,
                              writes taste-report.md/.json + screenshots. No npm install.
  references/
    spec-template.md          fill-in design spec (every gap a model would fill with defaults)
    directions.md             10 art directions × 3 contrast-checked palettes × 3 type pairings, 6 hero
                              compositions, and the rule to depart from them (no two pages alike)
    ai-tells.md               20 AI tells: evidence, detection, what to do instead
    fix-recipes.md            the exact fix for every audit rule
    fix-protocol.md           how to fix without breaking what works
    rubric.md                 11-dimension critique rubric, checkable vs. taste
    manual-audit.md           grep-able checks when no browser is available
    ui-screens.md             dashboards, app screens, multi-screen prototypes
bench/                        a baseline page + brief for comparing models with and without the skill
```

## Quick start

```bash
git clone https://github.com/hskelp9527-pixel/slop-slayer.git
```

Install the skill where your agent looks for skills, for example:

```bash
cp -r slop-slayer/skills/slop-slayer ~/.claude/skills/     # Claude Code
cp -r slop-slayer/skills/slop-slayer ~/.codex/skills/      # Codex
```

Then ask: *"Use slop-slayer to review and fix index.html"* or *"Build a landing page for … with slop-slayer"*. Agents without skill support: attach `SKILL.md` and say "follow these instructions".

Run the audit on its own:

```bash
node skills/slop-slayer/scripts/audit.mjs page.html --brief BRIEF.md --out taste-audit
node skills/slop-slayer/scripts/audit.mjs https://example.com --out taste-audit
```

Needs Node.js 20.10+ and any Chromium-based browser (Chrome, Edge, Chromium, Brave; found automatically, or `--browser <path>`). About 5 seconds per page. Exit code 0 when the gate passes, 1 when it fails.

## What the audit checks

| Category | Rules |
|---|---|
| Rendering & breakage | horizontal overflow, content cut off, text overlapping text, decorations painted over content, broken images |
| Layout, spacing & hierarchy | oversized headline, hero visual below the fold, unexplained gaps, uneven rhythm, sections off the grid, rows that don't line up, ragged cards |
| Typography | text under 12px, small body text, two body fonts, line-height, line length (Latin and CJK), type scale, weights |
| Colour & contrast | WCAG contrast measured against what is actually painted under the text (gradients, overlays, sibling layers), text over images |
| Interaction & affordances | removed focus outlines, hover effects on things you can't click, missing hover states, dead links, accordions without indicators, phone nav, tap targets |
| Polish & consistency | radii, button styles, shadows, spacing scale, border colours |
| Copy & content | placeholder text, dates that disagree with their weekdays, duplicate headings, text walls, overlong pages, plus a brief-coverage hint table |
| Originality (AI tells) | eyebrow labels, numbered sections, accent word in headline, glow blobs, arrows everywhere, everything in cards, slogan headings, em dashes, default indigo, gradient text, icon tiles, everything centred, placeholder visuals, generic social proof, buzzwords, tilted cards, glassmorphism, spec-sheet dressing, sidebar + card-grid dashboards, and a preset palette from this skill copied unchanged |

Two scores: **Craft** (0–100, higher is better) and **AI-look** (0–100, lower is better). The gate passes at 0 blockers, 0 majors and AI-look ≤ 15. On several professionally designed production sites we tested, AI-look stayed between 0 and 20; the benchmark baseline scores 84.

### Not one look

The skill picks a direction from the brief (a restaurant tool, a CLI and a jewellery brand get different starting points), then requires at least three departures from the preset: an accent taken from the brand's own world, a type pairing and a hero composition chosen for a reason, plus a signature element. The audit flags a preset copied unchanged (G20), because the first version of this skill showed what happens otherwise: two models, one brief, the same palette.

## Benchmark

`bench/` has a client brief, a baseline page that answers it the way a typical model does, and [instructions](bench/PROMPT.md) for comparing models with and without the skill. Never edit the baseline; each run works on a copy.

## Limits

- The script measures; it does not have taste. It catches the convergent failures designers agree on and the known AI tells. Whether the art direction is right for the brand is still a judgment call (the skill handles it with a spec, directions and the "swap test").
- Heuristics can misfire on complex sites (carousels, layered product mock-ups, canvas backgrounds). The fix protocol tells agents to note false positives instead of looping.
- Contrast over photos and video can't be measured; such text is listed for a manual check.

## Credits

Research: [Contra Labs](https://contralabs.com/research): Frontier Design Benchmark, Design Crit, the Human Creativity Benchmark and their landing-page studies. This project is independent and not affiliated with or endorsed by Contra; numbers quoted are from their public articles. Font stacks adapted from [Modern Font Stacks](https://github.com/system-fonts/modern-font-stacks) (CC0).

## License

MIT
