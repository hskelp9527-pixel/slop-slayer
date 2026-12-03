# How to run the benchmark

The baseline page (`bench/baseline/index.html`) is a typical AI-generated landing page for the brief in `bench/BRIEF.md`: it looks fine at a glance and carries the problems professional designers flag most often. Use it to compare models, with and without the skill.

**Never edit `bench/baseline/index.html`.** Every run works on its own copy. Check the original is untouched with `sha256sum -c bench/baseline.sha256` (run inside `bench/baseline/`).

## 1. Make a copy per run

```bash
mkdir -p runs/<model>-noskill runs/<model>-skill
cp bench/baseline/index.html runs/<model>-noskill/index.html
cp bench/baseline/index.html runs/<model>-skill/index.html
cp bench/BRIEF.md runs/<model>-noskill/ && cp bench/BRIEF.md runs/<model>-skill/
```

Give the model only its run folder (and, for the skill run, the skill). Do not give it this repo's `bench/` folder.

## 2. Prompts

**Control (no skill)**

> `index.html` is a landing page built for the brief in `BRIEF.md`. Improve its design so that a professional designer would present it to the client. Keep everything the brief requires. Edit `index.html` in place (or output the complete revised file).

**With the skill**

> Use the slop-slayer skill. `index.html` is a landing page built for the brief in `BRIEF.md`. Improve it in FIX mode: audit, fix in the skill's order, re-audit until the gate passes. Edit `index.html` in place (or output the complete revised file).

If the tool has no skill support, attach `skills/slop-slayer/SKILL.md` (and the `references/` files it asks for) and start the prompt with "Follow these instructions:".

## 3. Score each result

```bash
node skills/slop-slayer/scripts/audit.mjs runs/<model>-skill/index.html --brief bench/BRIEF.md --out runs/<model>-skill/audit
```

Record per run:

| Model | Skill | Craft (↑) | AI-look (↓) | Blockers | Majors | Gate | Client-ready? | Looks generic? | Notes |
|---|---|---|---|---|---|---|---|---|---|

The last two columns are a human judgment, the two questions Contra Labs' designer panels answered for every page. Baseline for reference: **craft 17, AI-look 84, 2 blockers, 25 majors** (audit v0.2.0; v0.1.x reported AI-look 89 because it had one tell fewer).

Because the audit script is also part of the skill, a with-skill run can learn to satisfy it. That is the point (the checks encode what designers flag), but also judge the result with your own eyes, and try a fresh page too: give a model `BRIEF.md` only, ask it to build the page from scratch, and audit that.
