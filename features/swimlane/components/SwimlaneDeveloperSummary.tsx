'use client';

import type { SwimlanePointTotals } from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';
import type { Developer } from '@/types';

import { useMemo } from 'react';

import { Avatar, getAvatarVariantForDeveloper } from '@/components/Avatar';
import { OverflowTooltip } from '@/components/OverflowTooltip';
import { DeveloperHeaderPoints } from '@/features/swimlane/components/DeveloperHeaderPoints';
import { FeatureLanePlanTerm } from '@/features/swimlane/components/FeatureLanePlanTerm';
import { FeatureLaneRowTitle } from '@/features/swimlane/components/FeatureLaneRowTitle';
import { useAssigneeVelocityReadout } from '@/features/swimlane/hooks/useAssigneeVelocity';
import { useFeatureLaneRoadmap } from '@/features/swimlane/hooks/useFeatureLaneRoadmap';
import { isFeatureLaneDraftRowId } from '@/features/swimlane/utils/featureSwimlaneRows';
import { featureLaneTitleMaxLines } from '@/features/swimlane/utils/featureSwimlaneRowTitles';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';
import { planTermOfFeature } from '@/lib/quarterlyPlans/quarterlyPlanSprintFeatures';
import { getInitials } from '@/utils/displayUtils';

/** Высота строки срока по роадмэпу с отступом: на столько меньше места названию фичи. */
const PLAN_TERM_LINE_PX = 20;

/**
 * Кто в строке и сколько у него работы: аватар, имя и итоги SP/TP с велосити.
 * В режиме фич строка — фича: вместо имени ключ и название, аватара и велосити нет.
 */
export function SwimlaneDeveloperSummary({
  developer,
  points,
  rowHeight,
}: {
  developer: Developer;
  points: SwimlanePointTotals;
  /** Высота зоны карточек строки: по ней считается, сколько строк названия фичи помещается. */
  rowHeight: number;
}) {
  const { isFeatureLane, renameFeatureRow, rowTitleById } = useFeatureLaneColumnUi();
  const velocityReadout = useAssigneeVelocityReadout(
    developer.id,
    developer.name,
    developer.role,
    points.hideTestPoints
  );
  const featureTitle = rowTitleById.get(developer.id);
  const { plans, sprintWindow } = useFeatureLaneRoadmap();
  const featureKey = featureTitle?.key;
  // Срок строки по роадмэпу: строка плана находится по ключу фичи.
  const planTerm = useMemo(
    () => (featureKey && sprintWindow ? planTermOfFeature(plans, featureKey, sprintWindow) : null),
    [featureKey, plans, sprintWindow]
  );
  // Переименовать можно только строку-черновик.
  const renameDraftRow =
    renameFeatureRow && isFeatureLaneDraftRowId(developer.id)
      ? (name: string) => renameFeatureRow(developer.id, name)
      : undefined;

  return (
    <div className="flex min-w-0 w-full items-center gap-2.5">
      {isFeatureLane ? null : (
        <Avatar
          avatarUrl={developer.avatarUrl}
          initials={getInitials(developer.name)}
          initialsVariant={getAvatarVariantForDeveloper(developer)}
          size="lg"
          title={developer.name}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {featureTitle ? (
          <FeatureLaneRowTitle
            issueKey={featureTitle.key}
            issueType={featureTitle.issueType}
            maxLines={featureLaneTitleMaxLines(rowHeight - (planTerm ? PLAN_TERM_LINE_PX : 0))}
            title={featureTitle.title}
            onRename={renameDraftRow}
          />
        ) : (
          <OverflowTooltip content={developer.name}>
            <span className="min-w-0 truncate text-sm font-bold leading-tight text-gray-900 dark:text-gray-100">
              {developer.name}
            </span>
          </OverflowTooltip>
        )}
        <div className="min-w-0 text-[11px] tabular-nums leading-tight text-gray-500 dark:text-gray-400">
          <DeveloperHeaderPoints
            points={points}
            role={developer.role}
            showBothPointKinds={isFeatureLane}
            velocity={isFeatureLane ? null : velocityReadout}
          />
        </div>
        {planTerm ? <FeatureLanePlanTerm term={planTerm} /> : null}
      </div>
    </div>
  );
}
