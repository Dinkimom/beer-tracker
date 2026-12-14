'use client';

import type { AgentIslandChat } from '../hooks/useAgentIslandChat';

import { observer } from 'mobx-react-lite';
import toast from 'react-hot-toast';

import { useConfirmDialog } from '@/components/ConfirmDialog';
import { useI18n } from '@/contexts/LanguageContext';
import {
  FLOATING_MENU_SHELL,
  FLOATING_TOOLBAR_GLASS,
} from '@/features/context-menu/contextMenuClasses';
import { sprintScope } from '@/lib/agentSessions/agentSessionScope';
import { useRootStore } from '@/lib/layers';
import {
  agentApproveAllNeedsConfirm,
  type AgentProposalSummary,
  summarizeAgentProposal,
} from '@/lib/sprints/sprintAgentProposalSummary';

import { AgentProposalReviewBar } from './AgentProposalReviewBar';
import { AgentSessionChat } from './AgentSessionChat';

interface SwimlaneAgentProposalToolbarProps {
  goalPreviewCount?: number;
  /** Драфт агента ждёт решения на доске. */
  hasPendingDraft: boolean;
  /** Состояние чата; открывает его ✨ в тулбаре инструментов. */
  island: AgentIslandChat;
  pendingCommentIds: readonly string[];
  positionPreviewCount?: number;
  sprintId?: number | null;
  onApproveAll: (commentIds: readonly string[]) => void;
  onRejectAll: (commentIds: readonly string[]) => void;
  /** Открыть сайдбар на целях: без него тулбары превью целей не смонтированы. */
  onRevealGoals?: () => void;
}

const SHELL_CLASS = `!rounded-xl ${FLOATING_MENU_SHELL} ${FLOATING_TOOLBAR_GLASS}`;

/** Сводка в окне «Принять всё»: сколько чего и что уйдёт в трекер. */
function approveAllMessage(summary: AgentProposalSummary, t: ReturnType<typeof useI18n>['t']): string {
  const lines = [t('comments.agentApproveAllMessage', { ...summary })];
  if (summary.cards > 0) lines.push(t('comments.agentApproveAllTracker'));
  if (summary.moves > 0) lines.push(t('comments.agentApproveAllMoves', { count: summary.moves }));
  if (summary.fromBacklog > 0) lines.push(t('comments.agentApproveAllBacklog', { count: summary.fromBacklog }));
  return lines.join(' ');
}

/**
 * Остров агента над тулбаром инструментов: карточка чата (со списком сессий) и строка ревью драфта «‹ 1/2 › ✓ ✗».
 * Строка — только пока драфт ждёт решения на доске. Чат открывают ✨ в тулбаре и «Агенту» в меню
 * задачи / заметки; сворачивают ✨, клик мимо острова и смена режима в тулбаре.
 */
export const SwimlaneAgentProposalToolbar = observer(function SwimlaneAgentProposalToolbar({
  goalPreviewCount = 0,
  hasPendingDraft,
  island,
  pendingCommentIds,
  positionPreviewCount = 0,
  sprintId = null,
  onApproveAll,
  onRejectAll,
  onRevealGoals,
}: SwimlaneAgentProposalToolbarProps) {
  const { t } = useI18n();
  const { sprintPlannerUi, taskPositions } = useRootStore();
  const { confirm, DialogComponent } = useConfirmDialog();
  const { panel, sessions } = island;

  if (!panel && !hasPendingDraft) {
    return null;
  }
  const pendingTotal = positionPreviewCount + goalPreviewCount + pendingCommentIds.length;
  const summary = summarizeAgentProposal({
    goals: goalPreviewCount,
    notes: pendingCommentIds.length,
    positions: taskPositions.planPatchPreviews.values(),
  });

  // Принятие пишет в трекер, отклонение стирает работу агента: обо всём сразу — только после вопроса.
  const approveAll = async () => {
    const ids = pendingCommentIds;
    if (agentApproveAllNeedsConfirm(summary)) {
      const ok = await confirm(approveAllMessage(summary, t), {
        confirmText: t('comments.agentApproveAll'),
        title: t('comments.agentApproveAllTitle'),
      });
      if (!ok) return;
    }
    onApproveAll(ids);
    toast.success(t('comments.agentApproveAllDone', { total: summary.total }));
  };
  const rejectAll = async () => {
    const ids = pendingCommentIds;
    const ok = await confirm(t('comments.agentRejectAllMessage', { total: summary.total }), {
      confirmText: t('comments.agentRejectAll'),
      title: t('comments.agentRejectAllTitle'),
      variant: 'destructive',
    });
    if (!ok) return;
    onRejectAll(ids);
    toast.success(t('comments.agentRejectAllDone'));
  };

  return (
    <div
      ref={island.islandRef}
      aria-label={t('comments.agentProposalAria')}
      // Во всю ширину колонки — она по тулбару инструментов: чат над ним той же ширины.
      className="pointer-events-auto relative self-stretch"
      data-agent-proposal-toolbar=""
    >
      {panel && sprintId != null ? (
        // Ширина — как у тулбара инструментов, но не уже 30rem (в режиме «По фичам» тулбар короче).
        <div className="absolute bottom-full left-1/2 mb-2 w-[max(100%,min(100vw-2rem,30rem))] -translate-x-1/2">
          <div className={`agent-island-chat-panel p-3 ${SHELL_CLASS}`} data-state={island.panelState}>
            <AgentSessionChat
              // Своя сессия — свой черновик: набранное для одной сессии не уезжает в другую.
              key={`${panel.chat.key}:${panel.session?.id ?? 'new'}`}
              autoFocus
              dev={panel.chat.dev}
              origin={panel.chat.origin}
              scope={sprintScope(sprintId)}
              session={panel.session}
              sessionList={{
                draftSessionId: sessions.draftSession?.id ?? null,
                open: island.listOpen,
                sessions: sessions.openSessions,
                unread: island.unread,
                onPick: island.openSession,
                onToggle: island.toggleList,
              }}
              onClear={island.clearChat}
              onContextRemove={island.removeContext}
              onContextSent={island.clearContext}
              onCreated={island.selectCreated}
              onStartDev={island.startDev}
            />
          </div>
        </div>
      ) : null}
      {hasPendingDraft ? (
        <AgentProposalReviewBar
          total={pendingTotal}
          onApproveAll={() => {
            approveAll().catch(() => undefined);
          }}
          onRejectAll={() => {
            rejectAll().catch(() => undefined);
          }}
          onRevealHidden={goalPreviewCount > 0 ? onRevealGoals : undefined}
          onSelectItem={(node) => {
            // Выбрана правка карточки — она в фокусе (кольцо, стрелка, остальное приглушено).
            const taskId = node?.closest('[data-agent-pending-host]')?.getAttribute('data-task-id') ?? null;
            sprintPlannerUi.focus.setPlanPatchSelectedTaskId(
              taskId != null && taskPositions.planPatchPreviews.has(taskId) ? taskId : null
            );
          }}
        />
      ) : null}
      {DialogComponent}
    </div>
  );
});
