import type { AccessProfile } from '@/lib/access/orgAccess';

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { AgentSessionRepliesSchema } from '@/lib/agentSessions/agentSession';
import { getIssueTrackerProviderClientForOrganization } from '@/lib/issueTrackerProvider/clientFactory';
import { getIssueForOrganization } from '@/lib/mcp/getIssueForOrganization';
import { getIssueSnapshotForOrganization } from '@/lib/mcp/getIssueSnapshotForOrganization';
import { loadMcpSprintContext, withPendingProposal, withQuarterContext } from '@/lib/mcp/mcpSprintContextWithDraft';
import { plannerWriteDenied, toolError, toolJson } from '@/lib/mcp/mcpToolResult';
import { resolveRegisteredMcpClientBrand } from '@/lib/mcp/oauth/mcpOAuthService';
import { registerAgentSessionMcpTools } from '@/lib/mcp/registerAgentSessionMcpTools';
import { registerDevTaskMcpTools } from '@/lib/mcp/registerDevTaskMcpTools';
import { registerIdentityMcpTools } from '@/lib/mcp/registerIdentityMcpTools';
import { registerQuarterlyPlanMcpTools } from '@/lib/mcp/registerQuarterlyPlanMcpTools';
import { registerRetroBoardMcpTools } from '@/lib/mcp/registerRetroBoardMcpTools';
import { registerSprintMoveMcpTools } from '@/lib/mcp/registerSprintMoveMcpTools';
import { registerTeamCompositionMcpTools } from '@/lib/mcp/registerTeamCompositionMcpTools';
import { searchIssuesForOrganization } from '@/lib/mcp/searchIssuesForOrganization';
import { searchSprintsForOrganization } from '@/lib/mcp/searchSprintsForOrganization';
import { loadSprintContextIncludes } from '@/lib/sprints/loadSprintContextIncludes';
import { buildSprintContextCapacity } from '@/lib/sprints/sprintContextCapacity';
import { compactSprintContext } from '@/lib/sprints/sprintContextCompact';
import { planPatchProposeResponse } from '@/lib/sprints/sprintPlanPatchProposeView';
import { SPRINT_PLAN_PATCH_MAX_OPS, SprintPlanPatchOpsSchema } from '@/lib/sprints/sprintPlanPatchSchema';
import {
  applySprintPlanPatch,
  proposeSprintPlanPatch,
} from '@/lib/sprints/sprintPlanPatchService';


export function createSprintContextMcpServer(input: {
  mcpClientId?: string;
  organizationId: string;
  profile: AccessProfile;
  userId: string;
}): McpServer {
  const server = new McpServer({
    name: 'beer-tracker-sprint-context',
    version: '1.12.0',
  });
  /** Клиент агента (claude, cursor…): подпись черновиков и журнала доски. */
  const resolveClientBrand = () =>
    input.mcpClientId ? resolveRegisteredMcpClientBrand(input.mcpClientId) : Promise.resolve(undefined);

  registerIdentityMcpTools(server, input);
  registerAgentSessionMcpTools(server, input);

  server.registerTool(
    'search_sprints',
    {
      description:
        'Find tracker sprints by a partial name (e.g. "Sprint 31", "RND Team 1"). Returns sprintId/boardId/status/dates — use sprintId with get_sprint_context. Prefer this when the user does not know the numeric sprint id.',
      inputSchema: {
        boardId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe('Optional board id to search only that board'),
        limit: z
          .number()
          .int()
          .positive()
          .max(50)
          .optional()
          .describe('Max hits to return (default 20)'),
        query: z
          .string()
          .describe('Substring of the sprint name (case-insensitive); empty = list recent/active'),
      },
    },
    async ({ boardId, limit, query }) => {
      try {
        const issueTracker = await getIssueTrackerProviderClientForOrganization(
          input.organizationId
        );
        const result = await searchSprintsForOrganization({
          boardId,
          issueTracker,
          limit,
          query,
        });
        return toolJson({
          hits: result.hits,
          hint: 'Pass hits[].sprintId to get_sprint_context. Name number ≠ sprintId (e.g. "Sprint 31" may be id 1152).',
          truncated: result.truncated,
          warnings: result.warnings,
        });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'get_sprint_context',
    {
      description:
        'Read-only Beer Tracker planning graph for a sprint. To read or plan a whole sprint pass view="compact": one line per card (assignee, key, start, length, SP, status, labels, flags), per person (assigneeId, load, overlaps, days away), per note and goal, with meta.boardVersion — small enough to read whole; the fields below describe the full view, which is over 100k characters for a 40-card board, so use it narrowed by assigneeId / taskIds / featureId or for details the compact view leaves out. Full view: positions (day/part + planVsActual + schedule + status/statusCategory/sprintHistory; storyPoints/testPoints and labels as the board shows them; inTrackerSprint=false = the card is saved on this board but the tracker has the issue in another sprint — the planner hides such a card and capacity ignores it: not work of this sprint), capacity (the board as the person sees it: saved cards of sprint issues plus unplannedTasks[].boardCard; sticky notes do not reserve time), unplannedTasks (issues in the tracker sprint with no saved position; storyPoints, labels, start/deadline from the tracker; boardCard {assigneeId, startDay, startPart, duration, startDate, endDate, source} = the planner still draws this issue on the swimlane by its tracker start/deadline dates, so the person sees a card there and it counts in capacity and overlaps; no boardCard = the issue is only in the sprint backlog; place either kind with propose_plan_patch upsertPosition), teamMembers (board roster with role=developer|tester|other, roleTitle, platforms), feature lanes, notes, links, goals, availability. positions and sprintGoals are the committed board. meta.boardVersion is the layout version of the whole board (ignores the filters of this call): other people edit the board while you work, so read the context again right before each propose_plan_patch and pass it there as ifBoardVersion. pendingProposal, when present, is an unconfirmed propose_plan_patch (translucent cards): positions[].beforeSchedule→afterSchedule and goals[].beforeText→afterText. sprintGoals items carry planRow {year, quarter, rowId} when the goal is linked to a quarterly plan epic or direction — it is then shown in that row on the quarterly board. Draft notes are notes[] with pendingApproval=true. lastApply, when present, is how the last application of your draft on this sprint ended — the person accepting its cards on the board (via=board) or apply_plan_patch (via=agent): appliedAt, proposalId, applied (ops written to the board) and problems[{op, target, error, trackerErrors}] — error = the op was not written; trackerErrors = the board changed but the tracker refused (tracker_sync_failed = sprint move/add, tracker_assignee_unresolved, tracker_dates_sync_failed), so the tracker and the board now differ for that issue: tell the person and fix it (e.g. move_issues_to_sprint) instead of assuming the draft landed. Read it after the person says the draft is accepted. Goals and notes accepted on the board are not listed there. notes[] carry width (parts from day/part), height (swimlane rows) and color (text notes) — see meta.legend.note; notes of one assignee that overlap in time get stacked into extra rows. Drafts are private: pendingProposal is only your own draft; agentSession is the session it belongs to (openComments = 💬 waiting for your reply — read them with get_agent_session). Prefer assigneeId/taskIds to keep the payload small. Filter “in work” via statusCategory (not-started|in-progress|paused|done), not raw statusType. meta.calendarDays are Mon–Fri columns (day index). meta.today = {date, day, relation}: day is today’s day index (null on a weekend or outside the sprint), relation = before_sprint|in_sprint|after_sprint. positions[].schedule is where the task should be today by the board plan: state scheduled (window ahead) | due_today (starts today) | in_window (started earlier, runs now) | overdue (window ended, not done) | done; partsLeft = planned parts from the start of today; notStartedForDays = still not started although the plan has run that many working days — use it, not planVsActual.slippedParts, to spot late starts. meta.weekendDays are Sat/Sun with no day index — do not plan there. meta.holidayCountry is the org Settings → Holiday calendar country; meta.holidayDays are that calendar’s non-working weekdays (same day index, unavailable in capacity). quarter (when the org has a saved quarterly plan for the sprint dates): team = the board’s team in the plan; plans[] per quarter the sprint touches with weeks, assignments (person × plan epic in the sprint weeks, with dates; endsInSprint = the assignment ends within this sprint, so the plan expects the epic finished here; taskIds = that person’s sprint tasks of the epic — empty means the plan expects work the sprint does not have), epics/directions (title, issueKey, done), tasks (sprint task → plan epicId/directionId: the task is the plan epic or its child, or a child of the direction’s tracker epic), outsidePlan (a person’s sprint tasks outside their planned epics and directions), pendingProposal (your own unaccepted propose_quarterly_plan draft: after = the same assignments/epics/tasks/outsidePlan as if the person accepted it; added/changed/removed = ids of assignments, epics and directions in the sprint weeks that the draft adds, changes or takes out; error = it no longer applies). Use it to plan the sprint from the roadmap and to flag drift; change the quarter only via propose_quarterly_plan (ifVersion = plans[].version). include: ["previousSprint"] adds previousSprint {sprintId, name, dates, status, people[]}: the board’s previous sprint, only tasks the tracker still keeps there and not done — the incoming tail; people[].parts = planned parts left from today (partsLeft), tasks[] carry state (as positions[].schedule.state), plannedStart/plannedEnd and onBoard (false = in the tracker sprint without a card, no dates). Add it when planning the next sprint while this one runs: a person’s real load = their tail + new work. include: ["nextSprint"] adds nextSprint with the same shape: everything already in the board’s next sprint, people[].parts = card lengths. Missing neighbour or load failure → meta.warnings. include: ["dependencies"] adds dependencies: tasks[] (only sprint tasks that have links) with waitsFor (what the task waits for: tracker blocked_by + board arrows into it), blocks (who waits for it) and relates; each side carries via (tracker|board), inThisSprint, done, statusCategory, sprint (the tracker sprint it is in now, when outside this one) and plannedStart/plannedEnd from its card on that sprint’s board; risk = not_planned (unfinished and on no board) or ends_after_start (finishes on or after the day the waiting task starts). waitingOutside lists sprint tasks waiting for unfinished work outside the sprint. Board arrows exist only within one sprint, so cross-sprint dependencies come from tracker links. Requires numeric tracker sprintId — call search_sprints first if only a name is known.',
      inputSchema: {
        assigneeId: z
          .string()
          .min(1)
          .optional()
          .describe('Optional staff:uuid or tracker user id — narrow positions/notes/capacity'),
        featureId: z
          .string()
          .optional()
          .describe('Optional feature lane id or tracker feature key to narrow the graph'),
        include: z
          .array(z.enum(['dependencies', 'nextSprint', 'previousSprint', 'quarter']))
          .optional()
          .describe(
            'Extra blocks. quarter: only matters with view=compact, which leaves the quarter block out unless asked (the full view always carries it). dependencies: tracker links (blocks / blocked_by / relates) of every sprint task plus board arrows, and where the other side is — its sprint, status and planned dates by its board card. previousSprint: unfinished work of the previous sprint of the board, by person (incoming tail). nextSprint: what is already in the next sprint, by person'
          ),
        sprintId: z
          .number()
          .int()
          .positive()
          .describe('Tracker sprint id from search_sprints or planner URL'),
        taskIds: z
          .array(z.string().min(1))
          .max(100)
          .optional()
          .describe('Optional issue keys to include (positions/links scoped to these tasks)'),
        view: z
          .enum(['compact', 'full'])
          .optional()
          .describe(
            'compact: the whole board as one line per card, person, note and goal (columns explains each line) — use it to read and plan a whole sprint: the full view of a 40-card board is over 100k characters and does not fit a tool result. full (default): every field as JSON — use it with assigneeId / taskIds / featureId, or when you need note geometry, diagrams, feature lanes or per-day capacity'
          ),
      },
    },
    async ({ assigneeId, featureId, include, sprintId, taskIds, view }) => {
      try {
        const compact = view === 'compact';
        const payload = await loadMcpSprintContext({
          assigneeId,
          featureId,
          organizationId: input.organizationId,
          sprintId,
          taskIds,
          viewerUserId: input.userId,
        });
        const withDraft = await withPendingProposal(payload, input.userId);
        // Квартал — самый тяжёлый блок: в компактном виде он только по запросу.
        const withQuarter =
          compact && !include?.includes('quarter')
            ? withDraft
            : await withQuarterContext(withDraft, { onlyMemberId: assigneeId, ownerId: input.userId });
        const blocks = (include ?? []).filter((item) => item !== 'quarter');
        const full =
          blocks.length > 0
            ? {
                ...withQuarter,
                ...(await loadSprintContextIncludes({ assigneeId, include: blocks, organizationId: input.organizationId, payload })),
              }
            : withQuarter;
        return toolJson(compact ? compactSprintContext(full) : full);
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'get_sprint_capacity',
    {
      description:
        'Capacity analysis for a sprint: per-person load vs free parts (meta.partsPerDay from org settings), overlaps, gaps, overloaded days; includes teamMembers roster with roles when board is known. Counted over the board as the person sees it: saved cards of sprint issues plus issues without a position that the planner draws by their tracker start/deadline dates (get_sprint_context unplannedTasks[].boardCard); a saved card of an issue that left the tracker sprint (positions[].inTrackerSprint=false) is hidden on the board and not counted. Sticky notes do not reserve capacity. meta.weekendDays are Sat/Sun (no day index). meta.holidayCountry comes from org Settings → Holiday calendar; meta.holidayDays for that country are unavailable for everyone — free gaps and totalMaxParts already exclude them. Vacation and sick leave make a person unavailable for the day; duty does not reduce capacity — work on a duty day is listed in dutyRisks (a risk to mention, not an overload). Prefer this over raw positions when answering "who is overloaded / where is free capacity".',
      inputSchema: {
        assigneeId: z
          .string()
          .min(1)
          .optional()
          .describe('Optional staff:uuid — capacity for one person'),
        featureId: z
          .string()
          .optional()
          .describe('Optional feature lane id — capacity only for that feature scope'),
        sprintId: z.number().int().positive().describe('Tracker sprint id'),
      },
    },
    async ({ assigneeId, featureId, sprintId }) => {
      try {
        const payload = await loadMcpSprintContext({
          assigneeId,
          featureId,
          organizationId: input.organizationId,
          sprintId,
          viewerUserId: input.userId,
        });
        return toolJson({
          capacity: payload.capacity ?? buildSprintContextCapacity(payload),
          meta: {
            calendarDays: payload.meta.calendarDays,
            featureId: payload.meta.featureId,
            holidayCountry: payload.meta.holidayCountry,
            holidayDays: payload.meta.holidayDays,
            partsPerDay: payload.meta.partsPerDay,
            sprintId: payload.meta.sprintId,
            sprintWindow: payload.meta.sprintWindow,
            warnings: payload.meta.warnings,
            weekendDays: payload.meta.weekendDays,
          },
          ...(payload.teamMembers && payload.teamMembers.length > 0
            ? { teamMembers: payload.teamMembers }
            : {}),
        });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'get_feature_context',
    {
      description:
        'Planning graph scoped to one feature lane (required featureId): positions, notes/diagrams, links, capacity for that feature. Same shape as get_sprint_context with meta.featureId set.',
      inputSchema: {
        featureId: z
          .string()
          .min(1)
          .describe('Feature lane id, draft id (feature-draft:…), or tracker feature/issue key'),
        sprintId: z.number().int().positive().describe('Tracker sprint id'),
      },
    },
    async ({ featureId, sprintId }) => {
      try {
        const payload = await loadMcpSprintContext({
          featureId,
          organizationId: input.organizationId,
          sprintId,
          viewerUserId: input.userId,
        });
        return toolJson(await withPendingProposal(payload, input.userId));
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'search_issues',
    {
      description:
        'Search tracker issues on a board/backlog (not only planned positions). Filter by text, issueType (e.g. Bug), status/statusType, priority, notInActiveSprint. statusType filters use planning statusCategory (Ready for development → not-started, not inProgress). Returns compact hits including statusCategory. Use before estimating backlog bugs.',
      inputSchema: {
        boardId: z.number().int().positive().describe('Tracker board id'),
        issueType: z
          .string()
          .optional()
          .describe('Issue type substring, e.g. Bug / Task'),
        limit: z.number().int().positive().max(50).optional().describe('Max hits (default 30)'),
        notInActiveSprint: z
          .boolean()
          .optional()
          .describe('When true, only issues with no sprint membership'),
        priority: z.string().optional().describe('Priority substring, e.g. Critical'),
        query: z
          .string()
          .optional()
          .describe('Optional text/key search; omit to scan board issues then filter'),
        status: z.string().optional().describe('Status key/display substring'),
        statusType: z
          .string()
          .optional()
          .describe('Planning filter: not-started|new|inProgress|done (uses statusCategory heuristics)'),
      },
    },
    async ({
      boardId,
      issueType,
      limit,
      notInActiveSprint,
      priority,
      query: queryText,
      status,
      statusType,
    }) => {
      try {
        const issueTracker = await getIssueTrackerProviderClientForOrganization(
          input.organizationId
        );
        const result = await searchIssuesForOrganization({
          filters: {
            boardId,
            issueType,
            limit,
            notInActiveSprint,
            priority,
            query: queryText,
            status,
            statusType,
          },
          issueTracker,
        });
        return toolJson({
          hits: result.hits,
          hint: 'Hits are tracker issues (not Beer Tracker positions). Prefer statusCategory over statusType for “in work”. Pair with get_issue / get_sprint_context.',
          truncated: result.truncated,
          warnings: result.warnings,
        });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'get_issue',
    {
      description:
        'Live tracker issue detail: summary, description, status/statusCategory, links, and comments (from changelog+comments API). Use after search_issues when you need full context for estimation or planning.',
      inputSchema: {
        includeComments: z
          .boolean()
          .optional()
          .describe('Default true; set false to skip comments fetch'),
        issueKey: z.string().min(1).describe('Tracker issue key, e.g. RND-123'),
      },
    },
    async ({ includeComments, issueKey }) => {
      try {
        const issueTracker = await getIssueTrackerProviderClientForOrganization(
          input.organizationId
        );
        const result = await getIssueForOrganization({
          includeComments,
          issueKey,
          issueTracker,
        });
        return toolJson({
          ...result,
          hint: 'Live tracker data. For synced dump (admin sync), use get_issue_snapshot.',
        });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'get_issue_snapshot',
    {
      description:
        'Read the Beer Tracker synced issue dump (`issue_snapshots` from admin Jira/Tracker sync). Offline/cached fields: summary, description, status, assignee, dates, syncedAt. Prefer get_issue for live comments/links.',
      inputSchema: {
        issueKey: z.string().min(1).describe('Tracker issue key, e.g. RND-123'),
      },
    },
    async ({ issueKey }) => {
      try {
        const result = await getIssueSnapshotForOrganization({
          issueKey,
          organizationId: input.organizationId,
        });
        return toolJson({
          ...result,
          hint: 'Snapshot from last org sync. Missing → run Admin → Sync / full rescan. Live detail: get_issue.',
        });
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'propose_plan_patch',
    {
      description:
        'Dry-run a Beer Tracker planning patch (positions, links, feature drafts, goals). By default createNote writes draft sticky notes immediately (translucent until apply), and position ops draw translucent cards on the board until apply: a new placement, a date move, a duration change, segment split (upsertPosition.segments), or deletePosition (removal from the planner sprint, original card stays until apply). To ADD a task to the plan (including already split into gaps): one upsertPosition with startDay/startPart/duration and optional segments[{startDay,startPart,duration},…]; set syncToTracker=true when the issue is not yet on the tracker sprint (propose returns issue_not_in_sprint + hints — re-propose with syncToTracker, then apply). If the hint says the issue is already on the planner, the move still applies without syncToTracker. Placing a card in a lane also makes that person the tracker assignee of the issue, with or without syncToTracker — the same happens when the person accepts the card on the board. warnings carry assignee_not_linked_to_tracker: <assigneeId> (<issues>) when the lane person has no tracker user: the card is placed, the tracker assignee stays as it was — tell the person (an admin links the employee to the tracker in team settings). To only re-split a task already on the board: pass segments without syncToTracker. To MOVE tasks to another sprint (e.g. carry unfinished work to the next sprint) in one patch: one deletePosition per task with moveToSprintId=<target tracker sprintId>, on the source sprintId. After apply — or after the person accepts the card on the board, which runs the same tracker sync as apply (sprint, start/deadline, assignee with syncToTracker) — the issues are in the target tracker sprint and gone from this board. An unplanned task drawn by tracker dates (unplannedTasks[].boardCard) counts as a card. A task without any card has nothing to accept on the board: propose warns move_without_card — it moves only through apply_plan_patch, or move it with move_issues_to_sprint once the person agrees. No per-issue tracker calls needed. To move issues right away without a draft and without the person accepting it on the board, use move_issues_to_sprint instead; never move issues between sprints in the tracker directly — the Beer Tracker card would stay behind. Envelope rules: startDay/startPart = segments[0]; duration = sum(segments[].duration); segments=[] clears the split. Pass ifBoardVersion = meta.boardVersion of the get_sprint_context you built the ops from: if someone changed the board since, warnings carry board_changed_since_read — re-read and re-check before the person accepts (the result returns the current boardVersion). A second propose with different ops does NOT silently replace an unconfirmed proposal — pass replacePending=true to discard it (or apply/reject first). The conflict error lists the pending positions, goals, and draft notes. The person has already seen that draft: if the new ops do not carry over some of its cards, goals or notes, the call fails with draft_message_required until you pass draftMessage saying what is gone and why (warnings then list them as dropped_from_pending). Same ops re-propose is idempotent. persistNotes=false for pure dry-run (warns if a pending proposal is already on the board). To draw arrows between notes created in the same patch, give each createNote a ref ("a", "b") and use ref:a / ref:b as upsertLink fromTaskId/toTaskId after those createNote ops; the result maps refs to note ids in noteRefs. Notes do NOT reserve capacity. warnings include note_overlap when a created/moved note overlaps another note of the same assignee in time (the lane grows taller); it names the first free slot. Preflight fails if updateNote/deleteNote/updateGoal/deleteGoal targets are missing. A patch takes up to 120 ops, so a whole sprint rebuild (cards, moves to the next sprint, notes, goals) fits one draft — a sprint holds one draft per person. Returns (detail=compact, the default) applyToken (TTL 30m), expiresAt, proposalId, boardVersion, warnings, hints, capacityPreview (load per person after the draft), opCounts, adjustedOps[{index, op}] (ops the server changed before signing: note heights fitted to the text — apply needs them at those indexes), persistNotes, draftNoteIds, noteRefs, agentSession. It does not repeat your ops. detail=full adds ops, summary (was→became, including note/goal text), schedule + scheduleBefore, positionChanges[{taskId,kind,before,after,beforeSchedule,afterSchedule,changes}] and contentChanges[{op,kind,beforeText,afterText}] for notes and goals — tens of thousands of characters on a big draft; ask for it only when you need the before/after to show the person. Read get_sprint_context.pendingProposal before a second propose — positions there stay the committed board. Pass sessionId when working on a session from list_agent_sessions; replies answer its openComments. Without sessionId the draft goes to the session of your current draft, or a new session titled by intent. Always call before apply_plan_patch. Part indices 0..meta.partsPerDay-1. Notes: updatedAt/updatedBy/version — pass ifVersion on updateNote for optimistic lock.',
      inputSchema: {
        detail: z
          .enum(['compact', 'full'])
          .optional()
          .describe('compact (default): token, warnings, hints, capacityPreview, opCounts, adjustedOps. full: also ops, summary, schedule + scheduleBefore, positionChanges, contentChanges — large, ask for it only to show the person a before/after.'),
        draftMessage: z
          .string()
          .max(2000)
          .optional()
          .describe('One or two sentences for the person: what this draft version does and why. Shown in the session.'),
        ifBoardVersion: z
          .string()
          .max(64)
          .optional()
          .describe('meta.boardVersion from the get_sprint_context you built these ops from. A different current version adds a board_changed_since_read warning.'),
        intent: z
          .string()
          .max(300)
          .optional()
          .describe('What the person asked for, in their words — titles a new session when there is no sessionId and no current draft.'),
        ops: SprintPlanPatchOpsSchema.describe(
          `1–${SPRINT_PLAN_PATCH_MAX_OPS} ops: upsertPosition (optional segments[], syncToTracker)|deletePosition (optional moveToSprintId)|createNote|updateNote|deleteNote|upsertLink|deleteLink|upsertFeatureDraft|createGoal|updateGoal|deleteGoal. ` +
            'createGoal/updateGoal take planRow {year, quarter, rowId}: the quarterly plan epic or direction the goal advances (rowId from get_sprint_context quarter.plans[].epics/directions, year/quarter of that plan; updateGoal planRow: null unlinks). ' +
            'A linked goal is shown in that row on the quarterly board in the sprint weeks — so never add a quarterly note (propose_quarterly_plan addNote) repeating a sprint goal; link the goal instead.'
        ),
        persistNotes: z
          .boolean()
          .optional()
          .describe(
            'Default true: write translucent createNote drafts and position-change cards now. false: dry-run only; those writes run on apply.'
          ),
        replies: AgentSessionRepliesSchema.optional().describe(
          'Answers to the session openComments: [{messageId, resolution: addressed|declined, text}] — what you changed or why not.'
        ),
        replacePending: z
          .boolean()
          .optional()
          .describe(
            'Required when a different unconfirmed proposal is already on the board and persistNotes=true. true discards that pending draft/previews before writing this one.'
          ),
        sessionId: z.string().uuid().optional().describe('Agent session id from list_agent_sessions / get_agent_session'),
        sprintId: z.number().int().positive().describe('Tracker sprint id'),
      },
    },
    async ({ detail, draftMessage, ifBoardVersion, intent, ops, persistNotes, replacePending, replies, sessionId, sprintId }) => {
      try {
        const denied = plannerWriteDenied(input.profile);
        if (denied) {
          return toolError(new Error(denied));
        }
        const clientBrand = await resolveClientBrand();
        const result = await proposeSprintPlanPatch({
          actorUserId: input.userId,
          draftMessage,
          ifBoardVersion,
          intent,
          clientBrand,
          ops,
          organizationId: input.organizationId,
          persistNotes,
          replacePending,
          replies,
          sessionId,
          sprintId,
        });
        return toolJson(planPatchProposeResponse(result, detail ?? 'compact'));
      } catch (error) {
        return toolError(error);
      }
    }
  );

  server.registerTool(
    'apply_plan_patch',
    {
      description:
        'Apply a previously proposed plan patch. Requires confirm=true, the applyToken and the proposed ops: the ops you sent to propose_plan_patch with every adjustedOps[].op of its result put at its index (the server fits note heights there), or the ops array of a detail=full result. The patch is applied in one transaction: draft notes are confirmed and ops written together. onError=stop (default): any failed op rolls back the whole patch (rolledBack=true, nothing applied; the token stays usable for a retry). onError=continue: a failed op is skipped, the rest are applied and per-op errors reported. Each applyToken works once: a repeat returns already_applied — propose again for a new token. upsertPosition writes the card start/deadline to the tracker issue and makes the lane person its tracker assignee (like a move on the board: moving a card to another lane reassigns the issue; a QA card changes nothing in the tracker, the team lane assigns nobody) and, with syncToTracker=true, first adds the issue to the tracker sprint; deletePosition without moveToSprintId clears the issue start/deadline in the tracker; deletePosition with moveToSprintId moves the issue to that tracker sprint after the patch is saved (a tracker failure does not undo the BT change: it is listed in applied[].trackerErrors of that op and later in get_sprint_context.lastApply — check them, the tracker and the board differ for that issue). Returns schedule + capacity. Not silent — refuse without confirm.',
      inputSchema: {
        applyToken: z.string().min(1).describe('Token from propose_plan_patch'),
        confirm: z
          .literal(true)
          .describe('Must be true — explicit approval to write'),
        onError: z
          .enum(['continue', 'stop'])
          .optional()
          .describe('stop (default): roll back the whole patch on the first failed op. continue: skip failed ops, apply the rest.'),
        ops: SprintPlanPatchOpsSchema.describe('The ops array from the propose_plan_patch result, as returned'),
        sprintId: z.number().int().positive().describe('Tracker sprint id'),
      },
    },
    async ({ applyToken, confirm, onError, ops, sprintId }) => {
      try {
        const denied = plannerWriteDenied(input.profile);
        if (denied) {
          return toolError(new Error(denied));
        }
        const clientBrand = await resolveClientBrand();
        const result = await applySprintPlanPatch({
          actorUserId: input.userId,
          applyToken,
          clientBrand,
          confirm,
          onError,
          ops,
          organizationId: input.organizationId,
          sprintId,
        });
        return toolJson(result);
      } catch (error) {
        return toolError(error);
      }
    }
  );

  registerRetroBoardMcpTools(server, input);
  registerQuarterlyPlanMcpTools(server, input);
  registerTeamCompositionMcpTools(server, input);
  registerSprintMoveMcpTools(server, input);
  registerDevTaskMcpTools(server, input);

  return server;
}
