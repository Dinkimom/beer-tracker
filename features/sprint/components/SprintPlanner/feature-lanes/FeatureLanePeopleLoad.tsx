'use client';

import type { PersonLoad } from '@/features/sprint/model/sprintPeopleLoad';

import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';

import { Avatar, getAvatarVariantForDeveloper } from '@/components/Avatar';
import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { UnestimatedTasksCount } from '@/features/sprint/components/UnestimatedTasksCount';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { useAssigneeVelocityLookup } from '@/features/swimlane/hooks/useAssigneeVelocity';
import { resolvePersonLoadReadout } from '@/features/swimlane/utils/personLoadReadout';
import { useRootStore } from '@/lib/layers';
import { formatPointsForDisplay } from '@/lib/pointsUtils';
import { getInitials } from '@/utils/displayUtils';

const CELL_CLASS =
  'flex min-w-[9.5rem] max-w-[14rem] flex-1 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all duration-200 active:scale-[0.98]';
const CELL_IDLE_CLASS =
  'border-gray-200 bg-white/60 hover:bg-gray-100 active:bg-gray-200 dark:border-gray-600 dark:bg-gray-800/60 dark:hover:bg-gray-700 dark:active:bg-gray-600';
const CELL_PICKED_CLASS =
  'border-blue-500 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 dark:border-blue-400 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 dark:active:bg-blue-900/80';

function barClass(over: boolean): string {
  return over ? 'bg-red-600 dark:bg-red-400' : 'bg-green-600 dark:bg-green-400';
}

/**
 * Полоса нагрузки в режиме «по фичам»: у каждого человека — сколько очков спринта стоит на нём из его
 * велосити. Строки там — фичи, и перегруз человека иначе не виден: его карточки лежат в разных строках.
 * Клик по человеку оставляет на доске яркими только его карточки.
 */
export const FeatureLanePeopleLoad = observer(function FeatureLanePeopleLoad() {
  const { t } = useI18n();
  const { peopleLoad } = useSprintBoard();
  const { focus } = useRootStore().sprintPlannerUi;
  const velocityOf = useAssigneeVelocityLookup();
  const picked = focus.loadPersonKey;

  // Полоса есть только в этом режиме: уходя из него, подсветку снимаем, иначе доска останется погашенной.
  useEffect(() => () => focus.setLoadPersonKey(null), [focus]);

  const cells: PersonLoad[] = peopleLoad.unassigned
    ? [...peopleLoad.people, peopleLoad.unassigned]
    : peopleLoad.people;
  if (cells.length === 0) {
    return null;
  }

  return (
    <div
      aria-label={t('sprintPlanner.featureLanes.loadAriaLabel')}
      className="flex min-w-0 items-stretch gap-2 overflow-x-auto scrollbar-thin-custom"
      data-feature-lane-people-load=""
      role="group"
    >
      <span className="w-20 shrink-0 self-center text-[11px] leading-tight text-ds-text-muted">
        {t('sprintPlanner.featureLanes.loadLabel')}
      </span>
      {cells.map((load) => {
        const { person } = load;
        const name = person?.name ?? t('task.card.noAssignee');
        const readout = resolvePersonLoadReadout(
          load.totals,
          person?.role,
          person ? velocityOf(person.id, person.name) : undefined
        );
        const isOver = readout.over > 0;
        const isPicked = picked === load.key;
        const used = formatPointsForDisplay(readout.used);
        // Задачи без оценки в сумму не вошли: без счётчика «0 sp» читается как «свободен».
        const unestimated =
          readout.unit === 'sp' ? load.totals.unestimatedSP : load.totals.unestimatedTP;
        return (
          <TextTooltip key={load.key} content={t('sprintPlanner.featureLanes.loadFocusHint')}>
            <button
              aria-pressed={isPicked}
              className={`${CELL_CLASS} ${isPicked ? CELL_PICKED_CLASS : CELL_IDLE_CLASS}`}
              data-load-over={isOver ? '' : undefined}
              data-load-person={load.key}
              type="button"
              onClick={() => focus.setLoadPersonKey(isPicked ? null : load.key)}
            >
              {person ? (
                <Avatar
                  avatarUrl={person.avatarUrl}
                  className="shrink-0"
                  initials={getInitials(person.name)}
                  initialsVariant={getAvatarVariantForDeveloper(person)}
                  size="sm"
                />
              ) : null}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="min-w-0 truncate text-xs font-semibold leading-tight text-gray-900 dark:text-gray-100">
                  {name}
                </span>
                {readout.share == null ? null : (
                  <span aria-hidden className="h-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600">
                    <span
                      className={`block h-full rounded-full ${barClass(isOver)}`}
                      style={{ width: `${Math.round(readout.share * 100)}%` }}
                    />
                  </span>
                )}
                <span className="flex min-w-0 items-center gap-1.5 text-[11px] tabular-nums leading-tight text-ds-text-muted">
                  <span className="min-w-0 truncate">
                    {readout.capacity == null
                      ? t('sprintPlanner.featureLanes.loadUsed', { unit: readout.unit, used })
                      : t('sprintPlanner.featureLanes.loadUsedOfCapacity', {
                          capacity: formatPointsForDisplay(readout.capacity),
                          unit: readout.unit,
                          used,
                        })}
                  </span>
                  {unestimated > 0 ? <UnestimatedTasksCount count={unestimated} /> : null}
                  {isOver ? (
                    <span className="shrink-0 rounded-full bg-red-100 px-1.5 font-semibold text-red-700 dark:bg-red-900/50 dark:text-red-300">
                      {t('sprintPlanner.featureLanes.loadOver', {
                        points: formatPointsForDisplay(readout.over),
                        unit: readout.unit,
                      })}
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
          </TextTooltip>
        );
      })}
    </div>
  );
});
