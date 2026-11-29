---
name: ui-audit
description: >-
  Agentic UI audit for Beer Tracker: drives /demo/planner into its states (menus, dialogs, panels, empty results,
  narrow window) in light and dark themes, reviews every screenshot against a UI checklist (consistency, layout,
  text, states, dark theme, feedback, affordance), triages detector findings (axe, clipping, cursor, hover,
  untranslated strings), dedupes against the backlog and records new problems with severity. Use when the user
  asks to look for UI problems, do a design or UX review, check the interface, find visual bugs
  or inconsistencies — not for regressions against a baseline (that is the regress skill).
---

# Аудит интерфейса (Cursor)

Read `e2e/UI_AUDIT.md` and follow it step by step. It is the shared base of this skill; the Claude Code variant
(`.claude/skills/ui-audit/SKILL.md`) inherits the same file. Change the steps there, not here.

Cursor specifics on top of the base:

- **Scope**: take it from the user's request (`all`, an area such as `board` or `retro`, or a list of states); nothing named means `all`.
- **Looking at frames**: open the PNG files from `e2e/.results/tour/` with the file reader, light and dark of the same state one after the other.
- **Big run** (the last section of the base): without parallel agents, go area by area and write findings down after each one.
