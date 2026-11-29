---
name: regress
description: >-
  Agentic regression for Beer Tracker: finds which test cases the current change touches, keeps the case
  catalog docs/TEST_CASES.md and the Playwright specs in e2e/ in sync with the product, runs functional and
  visual regression on /demo/planner, triages every failure and screenshot diff (bug / intended change / flake),
  and explores the changed flow beyond the scripted cases. Use when the user asks to run
  regression, e2e or visual tests, to update screenshot baselines, to add or generate tests for test cases,
  or when finishing a feature or fix that changes user-visible behaviour.
---

# Регресс (Cursor)

Read `e2e/REGRESS.md` and follow it step by step. It is the shared base of this skill; the Claude Code variant
(`.claude/skills/regress/SKILL.md`) inherits the same file. Change the steps there, not here.

Cursor specifics on top of the base:

- **Mode**: take it from the user's request (`affected`, `full`, `case TC-NNN`, `visual-update`); nothing named means `affected`.
- **Looking at images**: open the PNG files from `e2e/.results/artifacts/` and `e2e/visual/__screenshots__/` with the file reader; do not judge a visual diff from the test log alone.
- **Throwaway Playwright scripts** for step 5 go to a temp directory outside the repo.
