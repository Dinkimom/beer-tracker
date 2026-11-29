---
name: regress
description: >-
  Agentic regression for Beer Tracker: finds which test cases the current change touches, keeps the case
  catalog docs/TEST_CASES.md and the Playwright specs in e2e/ in sync with the product, runs functional and
  visual regression on /demo/planner, triages every failure and screenshot diff (bug / intended change / flake),
  and explores the changed flow beyond the scripted cases. Use when the user runs /regress, asks to run
  regression, e2e or visual tests, to update screenshot baselines, to add or generate tests for test cases,
  or when finishing a feature or fix that changes user-visible behaviour.
argument-hint: "[affected|full|case TC-NNN[,TC-NNN]|visual-update]"
---

# Регресс (Claude Code)

Arguments: `$ARGUMENTS` — the mode and scope described at the top of the base.

Read `e2e/REGRESS.md` and follow it step by step. It is the shared base of this skill; the Cursor variant
(`.cursor/skills/regress/SKILL.md`) inherits the same file. Change the steps there, not here.

Claude Code specifics on top of the base:

- **Looking at images** (failure screenshots, expected / actual / diff, new baselines): the Read tool.
- **Throwaway Playwright scripts** for step 5 go to the session scratchpad, not the repo.
- **Docker runs** (`pnpm e2e:visual`, `pnpm e2e:audit`) are slow: run them in the background and keep working on triage.
