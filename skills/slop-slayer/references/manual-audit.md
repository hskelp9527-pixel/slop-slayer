# Manual audit (when the script can't run)

Use this only if Node 20.10+ or a Chromium browser is unavailable. Work through every item by reading the HTML/CSS. Record findings in the same format as the script (rule ID, severity, where, evidence, fix) so the rest of the workflow is unchanged.

The searches below are regular expressions; run them with your search tool over the page's files.

## 1. AI tells (search, then look)

| Rule | Search for | Finding if |
|---|---|---|
| G1 eyebrow labels | `text-transform:\s*uppercase` together with `letter-spacing` on a class used before headings | used above most section headings |
| G2 numbered sections | `>\s*0[1-9]\b` and `\b0[1-9]\s*[—–/.-]` | section labels or headings start with 01, 02… |
| G3 accent word | `<h[12][^>]*>[^<]*<(em|i|span|mark)` | a word inside H1/H2 has its own style |
| G4 glow | `filter:\s*blur\(\s*([3-9]\d|\d{3})px` , `radial-gradient` on absolutely positioned elements | blobs behind the hero |
| G5 arrows | `→|↗|➜|›\s*<\/(a|button)` | most buttons/links end with an arrow |
| G6 cards | count `border-radius` + (`border:` or `background:` or `box-shadow`) on content wrappers | most sections are boxed |
| G7 slogans | headings like `X less. Y more.` | 2+ such headings |
| G8 em dashes | `—` in visible text | 3 or more |
| G9 indigo | `#6366f1|#4f46e5|#4338ca|#818cf8|#7c3aed|#8b5cf6|#a855f7|#a78bfa|#c084fc|indigo|violet|purple` | used as the accent |
| G10 gradient text | `background-clip:\s*text` | any |
| G11 icon tiles | emoji characters, or small square boxes with a tint holding an icon | repeated across cards |
| G12 centred | `text-align:\s*center` on section headings | nearly all sections |
| G13 placeholder visual | a large element full of empty `div`s with background colours and no text | any |
| G14 fake proof | `Trusted by|\d+%\s+satisf|24/7|★★★★★|thousands of|loved by` | not given by the brief |
| G15 buzzwords | `seamless|empower|unlock|supercharge|elevate|revolution|game.?changer|cutting.?edge|all.?in.?one|effortless|leverage|streamline|next level|the future of` | 3 or more |
| G16–G18 | `rotate\(`, `backdrop-filter`, mono all-caps "STATUS/FIG./v1.0" labels | decorative use |
| G20 preset unchanged | compare `--bg`, the body text colour and the accent with the palette tables in `directions.md` | all three equal (or nearly) a published palette |
| D1 dates | every "weekday + date (+ month)" in the copy | two dates in the same month imply different weekdays (e.g. Mon 24 and Sat 28) |

## 2. Typography

- T1/T2: search `font-size:\s*(\d+)px` — any value under 12 on visible text is Major; reading text (paragraphs, card descriptions) under 14 is Major.
- T3/T4: list every `font-family`. More than one family on paragraphs → Major. More than two families total (plus mono) → Minor.
- T5: display headings (≥ 32px) without `line-height` → Minor.
- T6: paragraph `line-height` outside 1.3–2.0 → Minor.
- T7: paragraphs inside containers wider than ~700px without `max-width` (≈ 65ch) → Major.
- T8/T9: count distinct `font-size` values (> 10 → Minor) and `font-weight` values (> 4 → Minor).

## 3. Colour & contrast

For each text colour, find the background it sits on (walk up the parents; gradients count as each of their colours). Compute contrast:

```
L(c) = 0.2126 R + 0.7152 G + 0.0722 B, where each channel v = c/255, v ≤ 0.03928 ? v/12.92 : ((v+0.055)/1.055)^2.4
ratio = (L_light + 0.05) / (L_dark + 0.05)        need ≥ 4.5 (≥ 3 for 24px+ or 18.7px+ bold)
```

Quick reference on white `#ffffff`: `#767676` = 4.5 (minimum), `#6b6b6b` = 5.3, `#5f5f5f` = 6.4, `#999999` = 2.85 (fails), `#9ca3af` = 2.5 (fails), `#a1a1aa` = 2.6 (fails). White text on `#8b5cf6` = 4.2 (fails), on `#6366f1` = 4.47 (fails, just). White on any pastel (`#c7d2fe`, `#e9d5ff`, `#fde68a`…) fails badly.

## 4. Layout

- L1: H1 font-size × number of words: a 6+ word headline above ~72px will take 3+ lines at 1440px → Major.
- L2: hero `padding-top` + H1 height + paragraph + buttons > 900px before the visual → Major.
- L5–L7: list every section's `padding`/`margin` top and bottom. Any one-off value (e.g. `margin-top: 240px`) or values that differ without a reason → Major (big gap) / Minor (uneven).
- L8: does every section use the same container class? A section with its own `max-width` and no `margin-inline: auto` → Major.
- L9: `margin-top`, `transform: translateY` or `align-self` on one item inside a grid/flex row → Major.
- L10: card rows without `align-items: stretch` + `margin-top: auto` on the buttons → Minor.
- R1/R2: fixed widths larger than 360px (`width:\s*[4-9]\d{2}px|width:\s*\d{4}px`) without `max-width: 100%` → Blocker on phones. Grids without a one-column rule under 768px → Major. `white-space: nowrap` on long text → Major.
- R4: `::before`/`::after` with `position: absolute` and a background, drawn across cards → Major.

## 5. Interaction

- I1: `outline:\s*(none|0)` on `:focus` without a `:focus-visible` rule → Major.
- I2: `cursor:\s*pointer` or `:hover { transform … }` on elements that are not `a`/`button` and contain no working link → Major.
- I3: buttons without a `:hover` rule → Minor.
- I4: `<a` without `href`, or `href="#"` → Major / Minor.
- I5: `summary { list-style: none }` without a replacement indicator → Minor.
- I6: nav links with no rule hiding or collapsing them under 768px → Major.

## 6. Polish

- K1: distinct `border-radius` values > 4 → Minor.
- K2: distinct button looks (fill/outline/gradient/pill) > 3 → Minor (≥ 5: Major).
- K3: distinct `box-shadow` values > 4 → Minor.
- K4: margin/padding values not on the 4/8 scale in most rules → Minor.

## 7. Then the seven hand checks

Answer them exactly as listed at the end of an audit report (brief, subject, swap test, voice, proof, focus, numbers).
