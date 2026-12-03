# App screens, dashboards and multi-screen prototypes

Everything in `SKILL.md` applies. These are the extra rules for product UI, from Contra's studies of AI design tools on dashboards and app briefs (2026): mobile apps were the weakest format for every tool; designers flagged inconsistent spacing, navigation that "didn't feel native", and cards packing "too much information into too little space"; navigation that differed between screens survived several rounds of correction.

## Start from the task, not the shell

1. Write the user's top 3 tasks for this screen in one line each ("see which runs failed today", "find a customer by email", "approve 3 pending requests").
2. The screen's main area serves task 1. Its most important number or list sits top-left of the content area.
3. Only then add navigation, filters and secondary panels.

The default "product slop" shell (left rail + four identical KPI cards + one big chart + indigo accent, G19) answers no task. Replace the KPI row with the one number that matters plus its context ("12 failed runs, 9 from one deploy at 14:02").

## Layout

- One shell for every screen: same nav, same header height, same page padding, same content width. Build the shell once and copy it; do not regenerate it per screen.
- Content width: tables and lists can be wide; forms and text max 640–720px.
- Density: base text 14–15px, line-height 1.45; table meta 13px minimum; row height 40–48px on desktop, 48–56px touch.
- Group with space and hairlines; cards only for objects the user picks between (projects, plans, files).
- Empty, loading and error states exist for every list and chart, with a next action ("No runs yet. Connect a repository").

## Data

- Numbers right-aligned in tables, `font-variant-numeric: tabular-nums`, units in the column header.
- Charts: labelled axes, real units, one highlighted series, a sentence that says what the chart shows ("Failures doubled after the 14:02 deploy").
- Mock data must be consistent with itself: totals add up, dates are in order, names are plausible and varied, statuses match the numbers.
- Status colours only for status (success/warning/danger), each with a text label (never colour alone).

## Controls

- Filters and segmented controls look like controls (border, hover, selected state), not like plain text.
- Primary action per screen: one filled button, top-right of the content area or at the end of the form.
- Destructive actions are secondary style plus a confirmation.
- Forms: labels above inputs, 44px tall inputs, helper text 13–14px in `--muted`, errors in text, not only red borders.

## Mobile app screens

- Use platform patterns: bottom tab bar (3–5 items) or top app bar with back button; no desktop sidebars squeezed onto a phone.
- One column. Tap targets ≥ 44×44px. Primary action reachable with the thumb (bottom area).
- Safe areas: keep content clear of the notch and the home indicator (`padding-bottom: env(safe-area-inset-bottom)`).
- 16px minimum for body and inputs (prevents zoom on iOS).

## Multi-screen prototypes

- Make the screens one at a time, and fix each before adding the next. New screens copy the broken flows of the old ones.
- Change cross-screen things (nav, header) by copying the finished version from one screen to the others, not by re-describing it.
- Keep a list of shared components (nav, page header, table, button, input, empty state) and reuse them exactly.

## Audit

Run `scripts/audit.mjs` on each screen. For app screens, these findings matter most: R1/R2 (overflow), I2/I3/I4 (affordances), T1 (small text), C1 (contrast), K2 (button styles), G19 (shell slop). Hero rules (L1, L2) and copy rules (P3, P4) matter less for internal tools.
