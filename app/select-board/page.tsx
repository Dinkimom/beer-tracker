'use client';

import type { SprintListItem } from '@/types/tracker';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthBackground, AuthCard } from '@/components/AuthScreenChrome';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';
import { boardSelectorLabel } from '@/features/board/boardSelectorLabel';
import { invalidateBoardsQuery } from '@/features/board/boardsQuery';
import { useBoards } from '@/features/board/hooks/useBoards';
import { useSelectedBoardStorage, useSelectedSprintStorage } from '@/hooks/useLocalStorage';
import { fetchSprints } from '@/lib/beerTrackerApi';
import { intlLocaleFor } from '@/lib/i18n/model';
import { buildPlannerPath } from '@/lib/planner/plannerUrl';
import { pickDefaultSprint } from '@/lib/planner/resolveValidatedSprintId';

function plannerUrlAfterBoardSelect(boardId: number, sprint: SprintListItem | null): string {
  if (sprint) {
    return `${buildPlannerPath(boardId, sprint.id)}?page=sprints&tab=board`;
  }
  return buildPlannerPath(boardId);
}

export default function SelectBoardPage() {
  const { language, t } = useI18n();
  const collatorLocale = intlLocaleFor(language);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { boards, isLoading: boardsLoading } = useBoards();
  const [selectedBoardId, setSelectedBoardId] = useSelectedBoardStorage();
  const [, setSelectedSprintId] = useSelectedSprintStorage();
  /** Доска, по которой идёт запрос спринтов (не путать с selectedBoardId из хранилища до завершения). */
  const [loadingBoardId, setLoadingBoardId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectBoard = async (boardId: number) => {
    try {
      setLoadingBoardId(boardId);
      setError(null);

      // Загружаем спринты для выбранной доски
      const sprintsData: SprintListItem[] = await fetchSprints(boardId);
      const sprintToSelect = pickDefaultSprint(sprintsData);

      // Сохраняем доску
      setSelectedBoardId(boardId);

      // Сохраняем спринт, если он найден
      if (sprintToSelect) {
        setSelectedSprintId(sprintToSelect.id);
      } else {
        setSelectedSprintId(null);
      }

      router.push(plannerUrlAfterBoardSelect(boardId, sprintToSelect));
    } catch (err) {
      console.error('Error loading sprints:', err);
      // Текст исключения — технический («Request failed with status code 500»), человеку не нужен.
      setError(t('selectBoard.loadSprintsFailed'));
    } finally {
      setLoadingBoardId(null);
    }
  };

  if (boardsLoading) {
    return (
      <AuthBackground>
        <AuthCard loading={t('common.loading')} />
      </AuthBackground>
    );
  }

  if (boards.length === 0) {
    return (
      <AuthBackground>
        <AuthCard description={t('selectBoard.emptyHint')} title={t('selectBoard.heading')}>
          <Button
            className="h-10 w-full"
            type="button"
            variant="outline"
            onClick={() => void invalidateBoardsQuery(queryClient)}
          >
            {t('selectBoard.refreshList')}
          </Button>
        </AuthCard>
      </AuthBackground>
    );
  }

  const isBusy = loadingBoardId !== null;
  const sortedBoards = [...boards].sort((a, b) =>
    boardSelectorLabel(a).localeCompare(boardSelectorLabel(b), collatorLocale, { sensitivity: 'base' })
  );

  return (
    <AuthBackground>
      <AuthCard title={t('selectBoard.heading')}>
        {error ? (
          <div className="mb-4">
            <AdminInlineAlert variant="error">{error}</AdminInlineAlert>
          </div>
        ) : null}
        {/* Команд бывает много: список прокручивается внутри карточки, заголовок остаётся на месте. */}
        <ul className="-mr-2 max-h-[min(60dvh,26rem)] space-y-2 overflow-y-auto pr-2">
          {sortedBoards.map((board) => {
            const teamHeading = boardSelectorLabel(board);
            const showTrackerBoardName = board.name.trim() !== teamHeading.trim();
            const isSelected = board.id === selectedBoardId;
            const isThisBoardLoading = loadingBoardId === board.id;
            const stateClasses = isSelected
              ? 'border-blue-500 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 dark:border-blue-400/60 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:active:bg-blue-500/35'
              : 'border-ds-border-subtle hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-600';
            return (
              <li key={board.team}>
                <button
                  aria-busy={isThisBoardLoading}
                  aria-label={t('selectBoard.ariaTeamBoard', { team: teamHeading, id: board.id })}
                  aria-pressed={isSelected}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none ${stateClasses} ${
                    isBusy && !isThisBoardLoading ? 'opacity-50' : ''
                  }`}
                  disabled={isBusy}
                  type="button"
                  onClick={() => handleSelectBoard(board.id)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-medium text-gray-900 dark:text-gray-100">
                      {teamHeading}
                    </span>
                    {showTrackerBoardName ? (
                      <span className="mt-0.5 block break-words text-xs text-ds-text-muted">
                        {t('selectBoard.trackerBoardLine', { name: board.name })}
                      </span>
                    ) : null}
                    <TextTooltip content={t('selectBoard.boardIdTitle')}>
                      <span className="mt-0.5 block font-mono text-xs text-ds-text-muted">
                        {t('selectBoard.boardIdLabel', { id: board.id })}
                      </span>
                    </TextTooltip>
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 text-ds-text-muted ${isThisBoardLoading ? 'animate-spin' : ''}`}
                    name={isThisBoardLoading ? 'loader' : 'chevron-right'}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </AuthCard>
    </AuthBackground>
  );
}
