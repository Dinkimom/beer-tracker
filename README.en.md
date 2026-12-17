<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/logo-button-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/logo-button-light.png" />
    <img src="./docs/media/logo-button-light.png" alt="Beer Tracker" height="44" />
  </picture>
</h1>

<p align="center">
  <a href="./README.md">Русский</a> · <strong>English</strong>
</p>

<p align="center">
  <strong>Sprint planner for Yandex Tracker and Jira</strong><br />
  Lay out work by person and day, groom the backlog, plan the quarter, track goals and burndown. An AI agent can draft the plan for you. Your issues stay in your tracker.
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/license-Apache%202.0-blue.svg" /></a>
  <a href="https://hub.docker.com/r/dinkimom/beer-tracker"><img alt="Docker Hub" src="https://img.shields.io/badge/docker-dinkimom%2Fbeer--tracker-2496ED?logo=docker&logoColor=white" /></a>
  <a href="./CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/version-1.47.0-informational" /></a>
</p>

<p align="center">
  <a href="https://dinkimom.github.io/beer-tracker/demo/planner/"><img alt="Try the demo" src="https://img.shields.io/badge/%E2%96%B6_Try_the_demo-no_sign--in_or_install-F59E0B?style=for-the-badge" /></a><br />
  <sub>The demo runs right in your browser on sample data: board, backlog, roadmap, retro and metrics. Your edits last until you reload the tab.</sub>
</p>

<p align="center">
  <a href="#planner">Planner</a> ·
  <a href="#agent">Agent</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#backlog">Backlog</a> ·
  <a href="#burndown">Burndown</a> ·
  <a href="#metrics">Metrics</a> ·
  <a href="#fact-timeline">Fact timeline</a> ·
  <a href="#retro">Retro</a> ·
  <a href="#collaboration">Collaboration</a> ·
  <a href="#used-by">Used by</a> ·
  <a href="#quick-start">Start</a> ·
  <a href="#mcp-for-agents">MCP</a>
</p>

## Planner

The grid covers the sprint’s working days, taken from the tracker. Each day has 2, 3, or 4 slots (three by default), and every developer and tester gets their own lane.

You can view the board by person, by feature, or as a kanban by status. Next to each name you see how much of their velocity is taken and by how much they are overloaded. Cards arrange themselves into rows; turn off auto-arrange to place tasks and notes by hand, and the whole team sees that layout.

Drag a card to move it, or pull its edge to change the duration. Time off and duty shifts show up on the same lanes. The sprint’s issue list sits on the right.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/drag-resize-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/drag-resize-light.webp" />
    <img src="./docs/media/drag-resize-light.webp" alt="Moving a card and changing its duration" width="900" />
  </picture>
</p>

To link two tasks, pick the Link tool, click one card and then the other; the link is saved in the tracker.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/link-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/link-light.webp" />
    <img src="./docs/media/link-light.webp" alt="Linking two tasks" width="900" />
  </picture>
</p>

You can pin notes to the board as the sprint goes, so nothing slips; links, checklists, and reactions work inside them.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/note-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/note-light.webp" />
    <img src="./docs/media/note-light.webp" alt="A checklist note on the board" width="900" />
  </picture>
</p>

## Agent

You can hand sprint planning to an AI agent: Claude, Cursor, or another MCP client. It reads the board, people’s workload, goals, and links, then suggests changes: who should take a task, what to pull from the backlog, what to drop or move to the next sprint.

The proposal appears on the board as a draft. Each card says what would change, and the ‹ › arrows step from one change to the next. You approve or reject changes one at a time or all at once, and the plan stays as it was until you do.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/agent-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/agent-light.webp" />
    <img src="./docs/media/agent-light.webp" alt="Agent proposal on the board: stepping through changes and confirming" width="900" />
  </picture>
</p>

You can leave a request for the agent in the planner’s chat, discuss the draft there, and ask for another version. The agent can also take a small task into code, from the card’s menu. [MCP for agents](#mcp-for-agents) explains how to connect one.

## Roadmap

A quarterly plan shared by the whole organization: all teams on one grid of weeks, with directions, epics, and tasks inside. Add a row by hand or link it to the tracker, and its title and status come from there. People are assigned down to the working day, in a discovery or delivery phase.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/roadmap-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/roadmap-light.webp" />
    <img src="./docs/media/roadmap-light.webp" alt="Roadmap: assigning a person to an epic and opening its tasks" width="900" />
  </picture>
</p>

The roadmap is tied to your sprints. Sprint goals show up in the plan’s rows. When a sprint board drifts from the quarter, the header says so and you choose what to sync. The plan also shows overlaps, time off, and duty shifts, keeps a version history, and accepts agent drafts.

## Backlog

Browse issues outside the sprint, filter by status and assignee, and pull them into the active sprint.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/backlog-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/backlog-light.webp" />
    <img src="./docs/media/backlog-light.webp" alt="Backlog" width="900" />
  </picture>
</p>

## Burndown

Story points and test points per sprint day, with an ideal line and a marker for today.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/burndown-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/burndown-light.webp" />
    <img src="./docs/media/burndown-light.webp" alt="Burndown SP/TP" width="900" />
  </picture>
</p>

## Metrics

A dashboard for the board over 2 to 8 quarters: say/do, velocity, cycle time, carry-over and bug share, each compared with the previous quarter. Per-sprint charts below show committed versus closed points, where the work went and where tasks wait. You can filter by team and export to CSV.

Every sprint gets a beer score: up to 100 points and five mugs for goals, delivery on commitments, testing, scope stability, flow, and rhythm. While the sprint is running, the board header shows a forecast.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/metrics-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/metrics-light.webp" />
    <img src="./docs/media/metrics-light.webp" alt="Sprint metrics by quarter" width="900" />
  </picture>
</p>

## Fact timeline

Sync pulls status history from the tracker and draws a **fact timeline** on the swimlane: when each issue was in progress, in review, and in test. It sits next to the plan rather than replacing it.

You start a sync from `/admin/sync`. Scheduled incremental sync needs Redis and `pnpm sync-worker`; a full rescan works without the worker. See [INSTALL.md](./docs/INSTALL.md) for details.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/fact-timeline-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/fact-timeline-light.webp" />
    <img src="./docs/media/fact-timeline-light.webp" alt="Fact timeline on the swimlane" width="900" />
  </picture>
</p>

## Retro

Columns, notes, images, comments, and reactions. The side panel breaks down the beer score, and its **Facts** block lists what was closed, added, dropped, and carried over, along with cycle time and bottlenecks from the changelog. Action items from the retro carry over into the next sprint.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/retro-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/retro-light.webp" />
    <img src="./docs/media/retro-light.webp" alt="Sprint retro board" width="900" />
  </picture>
</p>

## Collaboration

When several people open the same sprint, you see who is on the board and what they are doing: avatars in the header and on cards, with the action next to them (viewing, moving, editing, resizing). While someone is dragging a card, it is locked for everyone else. Positions, issues, links, comments, and the retro update without a page reload. There is also a shared sprint timer.

If you run more than one instance, you need Redis. Without it, realtime only works within a single process.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/collaboration-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/collaboration-light.webp" />
    <img src="./docs/media/collaboration-light.webp" alt="Collaboration: presence on the board" width="900" />
  </picture>
</p>

## Used by

Companies that run their sprints in Beer Tracker.

<!-- adopters: same order as docs/companies.md. Pair docs/media/companies/<id>-light.svg and <id>-dark.svg. -->
<p align="center">
  <a href="https://www.yclients.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/media/companies/yclients-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./docs/media/companies/yclients-light.svg" />
      <img src="./docs/media/companies/yclients-light.svg" alt="YCLIENTS" height="40" />
    </picture>
  </a>
</p>

## Quick start

To look around first, open the [demo](https://dinkimom.github.io/beer-tracker/demo/planner/) — no install needed.

```bash
cp env.example .env
# POSTGRES_PASSWORD, AUTH_SESSION_SECRET (≥32), ORG_SECRETS_ENCRYPTION_KEY (64 hex)
docker compose -f docker-compose.yml -f docker-compose.hub.yml up -d
```

Open [http://localhost:3000](http://localhost:3000) and connect your tracker. Images are on Docker Hub as [`dinkimom/beer-tracker`](https://hub.docker.com/r/dinkimom/beer-tracker), tag `1.47.0`.

[docs/INSTALL.md](./docs/INSTALL.md) covers installation, S3, sync, and running from source. [docs/ISSUE_TRACKERS.md](./docs/ISSUE_TRACKERS.md) explains how to pick a tracker per organization.

## MCP for agents

The MCP server runs on your own instance. The client (Cursor, Claude Desktop, or Claude Code) opens a browser where you sign in and grant access, and then gets a Bearer token with the `mcp:tools` scope. See [SPRINT_CONTEXT.md](./docs/SPRINT_CONTEXT.md) for details.

The agent proposes changes to the sprint and quarterly plans, and they apply once you confirm. Moving issues between sprints, time off, the retro, and team composition are written right away, with no draft on the board. It can:

- find a sprint (`search_sprints`) and load its planning graph: positions, capacity, goals, notes, links (`get_sprint_context`, `get_sprint_capacity`);
- find issues and people (`search_issues`, `resolve_person`) and open an issue or its snapshot;
- propose changes (`propose_plan_patch`) and apply them (`apply_plan_patch`);
- move issues to another sprint or to the backlog (`move_issues_to_sprint`);
- reply in the planner’s chat (`list_agent_sessions`, `reply_agent_session`) and take an issue into development (`get_task_brief`, `transition_issue`);
- read and edit the retro board (`get_retro_board`, `apply_retro_board`);
- read and fill in the quarterly plan and team absences (`get_quarterly_plan`, `propose_quarterly_plan` as a draft you accept on the board, `apply_availability_events`);
- view team composition and, as an organization admin, change it (`get_team_composition`, `search_tracker_users`, `apply_team_composition`).

| Prompt | What happens |
|--------|--------------|
| “What are the risks in sprint Demo 2615?” | The agent checks capacity and overlaps and briefly says who is overloaded |
| “Plan DEMO-101 for Alice” | The agent proposes positions and notes; a person reviews the preview and applies it |
| “Prepare the retro for Demo 2614” | The agent gathers the sprint’s facts and lays out draft cards on the retro board |

```json
{
  "mcpServers": {
    "beer-tracker-planning": {
      "url": "https://<your-bt-host>/api/mcp"
    }
  }
}
```

## Documentation

The guides below are in Russian.

| Document | What it covers |
|----------|----------------|
| [Install](./docs/INSTALL.md) | Docker, dev, env, sync |
| [Issue trackers](./docs/ISSUE_TRACKERS.md) | Yandex Tracker and Jira |
| [Capabilities](./docs/CAPABILITIES.md) | Full feature list |
| [Overview](./docs/PROJECT_OVERVIEW.md) | Who the product is for and which screens it has |
| [Sprint context / MCP](./docs/SPRINT_CONTEXT.md) | Planning graph and retro for agents |
| [Index](./docs/DOCUMENTATION_INDEX.md) | All documentation |

## Contributing

Commits need a [DCO](https://developercertificate.org/) sign-off (`git commit -s`); see [CONTRIBUTING.md](./CONTRIBUTING.md). Report vulnerabilities as described in [SECURITY.md](./SECURITY.md).

[ARCHITECTURE.md](./ARCHITECTURE.md) describes the stack and layers, and [docs/media/README.md](./docs/media/README.md) lists the screenshot slots. To add your company to “Used by”, follow [docs/companies.md](./docs/companies.md).

The epic planner and the old quarterly plan were removed from the product and replaced by the [roadmap](#roadmap). [Product steering](./docs/steering/product.md) explains why and lists what is still in progress.

## License

[Apache License 2.0](./LICENSE). Attribution is in [NOTICE](./NOTICE).
