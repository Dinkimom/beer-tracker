---
name: landing-docs
description: >-
  Refreshes the Beer Tracker landing page (README.md + README.en.md): retakes the
  screenshots and re-records the animations in docs/media from /demo/planner, brings the section text in line with
  the current product, then runs both languages through humanizer. Use when the user
  asks to update the landing, README screenshots, animations or README text.
---

# Refresh the landing page (Cursor)

Read `scripts/landing/README.md` and follow it step by step. It is the shared base of this skill; the Claude Code variant
(`.claude/skills/landing-docs/SKILL.md`) inherits the same file. Change the steps there, not here.

Cursor specifics on top of the base:

- **Mode**: take it from the user's request (`screens`, `clips`, `text`, `all`, optionally a list of slots); nothing named means `all`.
- **Looking at shots and frames**: open the image files with the file reader before keeping any of them.
- **Temp directory** (`$TMP` in the base): any directory outside the repo, for example `mktemp -d`.
- **Humanizer**: read the SKILL.md files at the paths given in the base and follow them.
