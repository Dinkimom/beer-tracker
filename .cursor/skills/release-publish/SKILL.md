---
name: release-publish
description: >-
  Bumps Beer Tracker semver, creates a GitHub Release on the public remote, and
  publishes multi-arch Docker Hub images. Use when the user asks to release,
  bump version, publish Docker images, push to Docker Hub, create a GitHub
  release, or run pnpm release for a new version.
---

# Release Beer Tracker (Cursor)

Read `scripts/release/README.md` and follow it step by step. It is the shared base of this skill; the Claude Code
variant (`.claude/skills/release-publish/SKILL.md`) inherits the same file. Change release steps there, not here.

Cursor specifics on top of the base:

- **Bump type**: if the user did not name it in the request, stop and ask before doing anything else.
- **Permissions**: git push, the Docker socket and Docker Hub need an unrestricted shell
  (`required_permissions: ["all"]`).
- **Watching CI** (step 5): if `gh` is available, `gh run list --repo Dinkimom/beer-tracker --workflow docker-hub.yml --limit 1`
  and `gh workflow run docker-hub.yml --repo Dinkimom/beer-tracker -f version=X.Y.Z -f latest=true` work in place
  of the `curl` calls.
