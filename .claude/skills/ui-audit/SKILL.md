---
name: ui-audit
description: >-
  Agentic UI audit for Beer Tracker: drives /demo/planner into its states (menus, dialogs, panels, empty results,
  narrow window) in light and dark themes, reviews every screenshot against a UI checklist (consistency, layout,
  text, states, dark theme, feedback, affordance), triages detector findings (axe, clipping, cursor, hover,
  untranslated strings), dedupes against the backlog and records new problems with severity. Use when the user
  runs /ui-audit, asks to look for UI problems, do a design or UX review, check the interface, find visual bugs
  or inconsistencies — not for regressions against a baseline (that is the regress skill).
argument-hint: "[all|board|backlog|retro|roadmap|<state>,<state>…]"
---

# Аудит интерфейса (Claude Code)

Arguments: `$ARGUMENTS` — the mode and scope described at the top of the base.

Read `e2e/UI_AUDIT.md` and follow it step by step. It is the shared base of this skill; the Cursor variant
(`.cursor/skills/ui-audit/SKILL.md`) inherits the same file. Change the steps there, not here.

Claude Code specifics on top of the base:

- **Looking at frames**: the Read tool, light and dark of the same state one after the other.
- **Big run** (the last section of the base): hand the areas to subagents in one message so they run in parallel;
  give each the state list, the frame paths, the checklist from step 2 and the rule "only what is visible, with a reference".
- **Report with pictures for the team**: offer to publish it as an artifact page.
