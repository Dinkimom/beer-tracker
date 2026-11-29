---
name: release-publish
description: >-
  Releases Beer Tracker: checks, version bump, tag push to the public remote,
  GitHub Release and multi-arch Docker Hub images (built by CI). Use when the
  user runs /release-publish or asks to release, bump the version or publish
  Docker images.
argument-hint: "<major|minor|patch|fix|X.Y.Z>"
disable-model-invocation: true
---

# Release Beer Tracker (Claude Code)

Bump argument: `$ARGUMENTS`.

Read `scripts/release/README.md` and follow it step by step. It is the shared base of this skill; the Cursor
variant (`.cursor/skills/release-publish/SKILL.md`) inherits the same file. Change release steps there, not here.

Claude Code specifics on top of the base:

- **Bump type** comes from `$ARGUMENTS`; ask only if it is empty or unclear.
- **Commits** end with the Claude Code `Co-Authored-By` trailer of the current session, including the
  pin commit from step 3.
- **Watching CI** (step 5): `gh` is not installed on this machine, use the `curl` calls from the base and a
  Monitor that polls the Docker Hub run every 30 s and exits when it is `completed`.
- **Denied command**: if permission to run `pnpm release` is denied, stop and give the user the exact command.
