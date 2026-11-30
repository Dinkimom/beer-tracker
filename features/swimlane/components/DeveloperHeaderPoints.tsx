'use client';

import type { SwimlanePointTotals } from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';

import { Fragment } from 'react';

import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { UnestimatedTasksCount } from '@/features/sprint/components/UnestimatedTasksCount';
import { PersonLoadBar } from '@/features/swimlane/components/PersonLoadBar';
import { PersonLoadOverBadge } from '@/features/swimlane/components/PersonLoadOverBadge';
import { formatPointsForDisplay, roundPointsForDisplay } from '@/lib/pointsUtils';

interface DeveloperHeaderVelocityReadout {
  points: number;
  sprintCount: number;
  unit: 'sp' | 'tp';
}

/** Занято из велосити в очках велосити: короткая шкала и перегруз в строке велосити. */
interface DeveloperHeaderLoad {
  capacity: number | null;
  over: number;
  share: number | null;
  unit: 'sp' | 'tp';
  used: number;
}


export function resolveDeveloperHeaderPointsVisibility(
  role: 'developer' | 'other' | 'tester' | undefined,
  totalSP: number,
  totalTP: number,
  showBothPointKinds = false,
  hasTasks?: boolean,
  /** Режим отдельных QA-задач: оценки в SP, TP в шапке не показываем. */
  hideTestPoints = false
): { hasPoints: boolean; showSP: boolean; showTP: boolean } {
  const rowHasWork = hasTasks ?? (totalSP > 0 || totalTP > 0);
  if (!rowHasWork) {
    return { hasPoints: false, showSP: false, showTP: false };
  }
  if (showBothPointKinds) {
    return { hasPoints: true, showSP: true, showTP: !hideTestPoints };
  }
  if (hideTestPoints) {
    return { hasPoints: true, showSP: true, showTP: false };
  }
  const hasSP = totalSP > 0;
  const hasTP = totalTP > 0;
  // Роль неизвестна (исполнитель спринта вне team_members) или «другое» — показываем то, что есть.
  if (role !== 'developer' && role !== 'tester') {
    return { hasPoints: true, showSP: hasSP || !hasTP, showTP: hasTP };
  }
  // По роли — свой вид очков; если он пуст, а другой нет — показываем другой, а не «0».
  const preferTP = role === 'tester' ? hasTP || !hasSP : hasTP && !hasSP;
  return { hasPoints: true, showSP: !preferTP, showTP: preferTP };
}

function formatHeaderPointValue(
  showProgress: boolean,
  completed: number,
  total: number,
  percent: number,
  unit: 'sp' | 'tp',
  includeUnits: boolean
): string {
  const displayTotal = roundPointsForDisplay(total);
  const displayCompleted = formatPointsForDisplay(completed);
  const displayTotalText = formatPointsForDisplay(displayTotal);
  if (showProgress) {
    return includeUnits
      ? `${displayCompleted}/${displayTotalText}${unit} (${percent}%)`
      : `${displayCompleted}/${displayTotalText} (${percent}%)`;
  }
  return includeUnits ? `${displayTotalText}${unit}` : displayTotalText;
}

export function formatDeveloperHeaderPointsContent(
  showProgress: boolean,
  completedSP: number,
  totalSP: number,
  percentSP: number,
  completedTP: number,
  totalTP: number,
  percentTP: number,
  includeUnits = false
): { spContent: string; tpContent: string } {
  return {
    spContent: formatHeaderPointValue(
      showProgress,
      completedSP,
      totalSP,
      percentSP,
      'sp',
      includeUnits
    ),
    tpContent: formatHeaderPointValue(
      showProgress,
      completedTP,
      totalTP,
      percentTP,
      'tp',
      includeUnits
    ),
  };
}

function velocityTooltipKey(unit: 'sp' | 'tp'): string {
  return unit === 'sp'
    ? 'sprintPlanner.swimlane.velocityTooltipSp'
    : 'sprintPlanner.swimlane.velocityTooltipTp';
}

function developerHeaderPointTitleKey(showProgress: boolean, kind: 'sp' | 'tp'): string {
  const base = 'sprintPlanner.swimlane.pointsTooltip';
  if (kind === 'sp') {
    return showProgress ? `${base}.spProgress` : `${base}.sp`;
  }
  return showProgress ? `${base}.tpProgress` : `${base}.tp`;
}

function renderLoadBar(
  load: DeveloperHeaderLoad | null,
  t: (key: string, params?: Record<string, number | string>) => string
) {
  if (load?.share == null || load.capacity == null) return null;
  const usedOfCapacity = t('sprintPlanner.featureLanes.loadUsedOfCapacity', {
    capacity: formatPointsForDisplay(load.capacity),
    unit: load.unit,
    used: formatPointsForDisplay(load.used),
  });
  return (
    <TextTooltip content={`${t('sprintPlanner.featureLanes.loadLabel')}: ${usedOfCapacity}`}>
      <span className="block w-12 shrink-0 py-1">
        <PersonLoadBar over={load.over > 0} share={load.share} />
      </span>
    </TextTooltip>
  );
}

function renderVelocityLine(
  velocity: DeveloperHeaderVelocityReadout | null,
  load: DeveloperHeaderLoad | null,
  t: (key: string, params?: Record<string, number | string>) => string
) {
  if (!velocity) return null;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <TextTooltip content={t(velocityTooltipKey(velocity.unit), { count: velocity.sprintCount })}>
        <span className="min-w-0 truncate">
          {t('sprintPlanner.swimlane.velocityLabel', {
            points: formatPointsForDisplay(velocity.points),
          })}
        </span>
      </TextTooltip>
      {renderLoadBar(load, t)}
      {load && load.over > 0 ? <PersonLoadOverBadge over={load.over} unit={load.unit} /> : null}
    </span>
  );
}

/** Строка итогов в шапке дорожки: сделано/всего по SP и TP, неоценённые, занято из велосити. */
export function DeveloperHeaderPoints({
  load,
  points,
  role,
  showBothPointKinds,
  velocity,
}: {
  /** Сколько занято из велосити; null — велосити нет или строка — фича. */
  load: DeveloperHeaderLoad | null;
  /** Итоги строки: объём, сделано, неоценённые; режим отдельных QA-задач — только SP. */
  points: SwimlanePointTotals;
  /** Разработчику показываем SP, тестировщику — TP. */
  role?: 'developer' | 'other' | 'tester';
  /** Строка фичи: сразу SP и TP. */
  showBothPointKinds: boolean;
  /** Средний велосити за последние закрытые спринты. */
  velocity: DeveloperHeaderVelocityReadout | null;
}) {
  const { t } = useI18n();
  const showProgress = true;
  const { hasPoints, showSP, showTP } = resolveDeveloperHeaderPointsVisibility(
    role,
    points.totalSP,
    points.totalTP,
    showBothPointKinds,
    points.hasVolumeTasks,
    points.hideTestPoints
  );
  const { spContent, tpContent } = formatDeveloperHeaderPointsContent(
    showProgress,
    points.completedSP,
    points.totalSP,
    points.percentSP,
    points.completedTP,
    points.totalTP,
    points.percentTP,
    showSP && showTP
  );
  // Неоценённые — того вида очков, что показан (строка фичи с SP и TP — по SP).
  const unestimatedCount = showSP ? points.unestimatedSP : points.unestimatedTP;
  const shownTotal = showSP ? points.totalSP : points.totalTP;
  // Оценённого объёма нет — вместо «0/0» только счётчик неоценённых.
  const onlyUnestimated = !(showSP && showTP) && roundPointsForDisplay(shownTotal) <= 0;
  const showPoints = !(unestimatedCount > 0 && onlyUnestimated);
  const parts = [
    showPoints && showSP ? { content: spContent, kind: 'sp' as const } : null,
    showPoints && showTP ? { content: tpContent, kind: 'tp' as const } : null,
    unestimatedCount > 0 ? { content: '', kind: 'unestimated' as const } : null,
  ].filter((part) => part != null);
  const sprintLine = hasPoints
    ? parts.map((part, index) => (
        <Fragment key={part.kind}>
          {index > 0 ? <span aria-hidden> · </span> : null}
          {part.kind === 'unestimated' ? (
            <UnestimatedTasksCount count={unestimatedCount} />
          ) : (
            <TextTooltip content={t(developerHeaderPointTitleKey(showProgress, part.kind))}>
              <span>{part.content}</span>
            </TextTooltip>
          )}
        </Fragment>
      ))
    : t('sprintPlanner.swimlane.noTasks');

  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="min-w-0 truncate">{sprintLine}</span>
      {renderVelocityLine(velocity, load, t)}
    </span>
  );
}
