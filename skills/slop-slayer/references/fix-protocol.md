# Fix protocol

How to change a page without breaking what already works. Written from what went wrong when professional designers iterated with AI design tools (Contra Labs session studies, 2026):

- A tool fixed 17 flagged issues in a round and created 18 new ones; total issues stayed flat for five rounds.
- A vague "reconsider / step back" prompt caused the biggest quality drop in a session, and the session never recovered.
- Small, specific edits that named one element and exact values (e.g. hex codes) landed reliably.
- Asking for the same cross-page fix again, more firmly, did not help; rephrasing as a concrete copy-this-to-there instruction did.
- During targeted fixes, models broke things they were not asked to touch (a hero lost its background and its text contrast).

## The loop

1. **Snapshot.** Copy the page to `page.before.html` and keep the first audit report (`taste-audit/` → rename to `taste-audit-before/`).
2. **Foundation first (only if the report has T3/T8/K1/K2/K4 or G9).** Add the token block from `fix-recipes.md`, then replace hard-coded values with tokens. This single change usually clears several findings at once.
3. **One finding at a time, in this order:**
   1. Blockers
   2. Majors in Rendering, Layout, Contrast
   3. AI tells (G-rules), starting with the Majors
   4. Remaining Majors
   5. Minors
4. **For each finding:**
   - Read its *Where* and *Evidence*. Find the exact selector in the code.
   - Apply the recipe (`fix-recipes.md` or `ai-tells.md`) with the values the report gives.
   - Change only that selector/element. Do not restyle neighbours "while you're there".
   - Write one line in a change log: `#7 G3 accent word: removed <em> from h1`.
5. **Re-audit after each group** (not after every line): `node scripts/audit.mjs page.html --out taste-audit`.
6. **Regression rule.** Compare counts with the previous report. If a fix created a new Blocker or Major, undo that fix and try the next option in the recipe.
7. **Stop** when the gate passes and the hand checks are all "yes", or after 3 rounds. Report what is left and why.

## Rules that prevent damage

- Never respond to a finding with "redesign the page". Structural changes (a new layout, a new direction) happen in Step 1 (the spec), then you rebuild from the spec, then you audit again.
- Name exact values: `color: #5f5f5f`, not "a bit darker".
- One source of truth: tokens in `:root`. If you need a new value, add a token, don't hard-code.
- Mobile fixes go inside `@media (max-width: 767px)` so desktop stays as it was.
- Keep the content the brief requires. Removing a required section to make a finding disappear is a failure.
- A false positive is allowed: write `#12 R4 false positive: the line is a deliberate timeline that sits behind the cards (z-index -1); screenshot checked` and move on.

## Rebuild instead of patching when

- The report shows 8+ AI tells or the swap test fails (the page could be anyone's). Patch-fixing tells one by one leaves a generic skeleton. Write the spec (Step 1) and rebuild the page from it, reusing the copy that is specific and true.
- The layout breaks in many places on the phone. Rebuild the layout mobile-first with the shared container and spacing tokens.
- The report shows G20 (preset palette unchanged). Go back to section 2 of the spec and make the three departures there; nudging one hex value to silence the rule defeats its purpose.

## Hand-over note (template)

```
Audit before: craft 31, AI-look 54, 1 blocker / 12 majors / 15 minors
Audit after:  craft 88, AI-look 4, 0 / 0 / 3 (gate PASS)
Changed: tokens + type scale; removed glow, gradient headline word, emoji icons; app mock rebuilt with real records; 6 contrast pairs fixed; plan cards aligned; nav collapses under 768px
Left as is: K3 shadows, 5 found but 3 come from the focus ring style (false positive)
Hand checks: brief yes, subject yes, swap test yes, voice yes, proof yes, focus yes
```
