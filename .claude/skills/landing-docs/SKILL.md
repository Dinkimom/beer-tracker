---
name: landing-docs
description: >-
  Refreshes the Beer Tracker landing page (README.md + README.en.md): retakes the
  screenshots and re-records the animations in docs/media from /demo/planner, brings the section text in line with
  the current product, then runs both languages through humanizer. Use when the user
  runs /landing-docs or asks to update the landing, README screenshots, animations or README text.
argument-hint: "[screens|text|all] [slot,slot…]"
---

# Refresh the landing page (Claude Code)

Arguments: `$ARGUMENTS` — the mode and scope described at the top of the base.

Read `scripts/landing/README.md` and follow it step by step. It is the shared base of this skill; the Cursor variant
(`.cursor/skills/landing-docs/SKILL.md`) inherits the same file. Change the steps there, not here.

Claude Code specifics on top of the base:

- **Looking at shots and frames**: the Read tool.
- **Temp directory** (`$TMP` in the base, frames and extracted prose): the session scratchpad.
- **Recording all clips** takes about 10 minutes: run `record.cjs` in the background.
- **Humanizer**: invoke `humanizer-ru` / `humanizer` with the Skill tool if they are listed; otherwise read the SKILL.md paths from the base.
