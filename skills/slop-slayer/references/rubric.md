# Design critique rubric

Use this to write a critique, or to check a page when you want more than the audit measures.

**Where it comes from.** The 11 dimensions and 3 groups follow the Design Critique Rubric that Contra Labs uses in its Frontier Design Benchmark (its scores correlated with professional designers' rankings at r = 0.94). The checks under each dimension are this skill's own, built from the failures designers marked most often in Contra's annotation studies (1,500+ marked problems on AI-built landing pages). The issue categories and the three severity levels follow those studies.

**Two kinds of checks** (Contra's Human Creativity Benchmark separates them):

- ✔ **Checkable** — designers agree on these; there is a right answer. Fix them all.
- ✦ **Taste** — designers legitimately disagree. Do not chase a universal "best"; make a clear, defensible choice that fits the brief and is consistent across the page.

Severity: **Blocker** (can't be shown to a client while it remains) · **Major** (rework before showing) · **Minor** (polish).

---

## Structure

### 1. Hierarchy & emphasis
- ✔ One focal point per screen-height, and it is the most important thing there. (hand check 6)
- ✔ Heading levels step down visibly: H1 > H2 > H3 > body. (L3, L4)
- ✔ The primary action is the most prominent control on the page. (K2)
- ✔ The H1 fits in ≤ 2 lines on desktop and leaves room for the visual and the call to action in the first screen. (L1, L2)
- ✦ How loud the hero is (huge type vs. quiet type with a big visual).

### 2. Composition & layout
- ✔ All sections share one container and one left edge. (L8)
- ✔ Items side by side align at the top; card rows share height and button baseline. (L9, L10)
- ✔ Section spacing comes from one token; no unexplained gaps or cramped joins. (L5, L6, L7)
- ✔ Works at 390px: no sideways scroll, nothing cut off. (R1, R2, R6)
- ✔ Composition is balanced: no column crammed while the other is empty.
- ✦ Symmetric vs. asymmetric grid; text and image overlapping or side by side.

### 3. Grouping & separation
- ✔ Related things sit close together, unrelated things further apart (space inside a group < space between groups).
- ✔ Separation uses space, rules or type before boxes; not everything is a card. (G6)
- ✦ Rules vs. tints vs. whitespace as the main separator.

## Visual craft

### 4. Typography
- ✔ One family for reading text, ≤ 2 families total (+ mono). (T3, T4)
- ✔ A scale of 6–8 sizes; 2–3 weights. (T8, T9)
- ✔ Body 16–18px, line-height 1.5–1.7, 45–75 characters per line (CJK 30–40). (T2, T6, T7)
- ✔ Nothing a visitor must read under 12px. (T1)
- ✔ Display headings have an explicit tight line-height. (T5)
- ✦ Which typefaces; serif vs. sans; how expressive the display type is.

### 5. Colour
- ✔ Text contrast ≥ 4.5:1 (≥ 3:1 for large text), including on gradients and images. (C1, C2)
- ✔ Colour roles are defined (background, surface, ink, muted, line, accent) and used consistently.
- ✔ One accent, used for meaning (actions, highlights), not decoration.
- ✦ The palette itself: it should come from the brand's world, not from defaults. (G9)

### 6. Consistency & polish
- ✔ Three button styles; same action, same style. (K2)
- ✔ 2–3 radii, ≤ 2 shadows, one border colour, spacing on a 4/8 scale. (K1, K3, K4, K5)
- ✔ Every interactive element has hover, active and focus-visible states. (I1, I3)
- ✔ No decoration crosses text or cards; nothing overlaps by accident. (R3, R4)
- ✔ Repeated elements are identical (same line count pattern, same icon size, same caption style).

### 7. Imagery, icons & graphics
- ✔ The main visual shows the real product or subject with real content; no placeholder bars. (G13, hand check 2)
- ✔ Icons come from one consistent set, or there are none; no emoji as icons. (G11)
- ✔ Visuals explain something (how it works, what you get), not just decorate.
- ✦ Illustration style, photography vs. drawn UI, amount of imagery.

## Content & use

### 8. Brand fit & expression
- ✔ Passes the swap test: replacing the brand name breaks the page. (hand check 3)
- ✔ One signature element from the brand's own world.
- ✔ No AI tells, and no preset palette copied unchanged. (G1–G20)
- ✦ How bold the brand expression is: designers' own choices diverge here most.

### 9. Usability & affordance
- ✔ Clickable things look clickable; non-clickable things don't. (I2)
- ✔ Every link works; nav works on phones; tap targets ≥ 44px. (I4, I6, I7)
- ✔ Accordions, tabs, toggles show their state. (I5)
- ✔ The page is scannable: short sections, clear headings, no walls of text. (P3, P4)

### 10. Content & copy
- ✔ Every requirement in the brief is present; nothing contradicts it. (hand check 1)
- ✔ Copy is specific: what it does, for whom, how, with real numbers. No filler words, slogans, or em-dash tics. (G7, G8, G15)
- ✔ Proof is real or absent. No placeholder text. (G14, P1)
- ✔ Numbers agree: dates match their weekdays, totals equal their parts, figures shown twice are identical, every metric has context (target, comparison, unit). (D1, hand check 7)
- ✦ Voice and humour, as long as it matches the brief.

### 11. Accessibility
- ✔ Contrast and sizes as above. (C1, T1)
- ✔ Visible keyboard focus; everything reachable by keyboard. (I1, I4)
- ✔ Semantic headings in order; alt text; form labels. (A1)
- ✔ Motion respects `prefers-reduced-motion`; nothing essential depends on hover.

---

## The two verdicts

Every critique ends with the questions Contra's panels answered for each page:

1. **Would you present this to a client as it is?** Yes only if there are no Blockers or Majors and the hand checks pass.
2. **Does it look generic?** Yes if the swap test fails or 3+ AI tells remain. In the studies this verdict hurt a page as much as a blocker bug, so treat "yes" as a Major.

## Critique format

```
Client-ready: no. The signup form's labels are unreadable (pale grey on white, 1.9:1) and the plan cards don't line up.
Generic: yes. Glow behind the hero, gradient headline word, emoji icons in tinted squares; the page would fit any app.

| # | Severity | Category | Where | Evidence (measured) | Fix (exact change) |
|---|---|---|---|---|---|
| 1 | Blocker | Colour & contrast | form.signup label | #c8c8c8 on #ffffff = 1.9:1 | text → #5f5f5f |
| 2 | Major | Layout | .plans > .plan:nth-child(2) | top edge 32px below its siblings (transform: translateY) | remove transform; feature with a 2px accent border |
…
Scores: craft 31 (target ≥ 80), AI-look 54 (target ≤ 15)
```
