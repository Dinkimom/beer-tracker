'use client';

import type {
  PlanPatchChangeChip,
  PlanPatchChangeTone,
  PlanPatchPositionPreview,
} from '@/lib/sprints/sprintPlanPatchPositionPreview';
import type { Developer } from '@/types';
import type { SprintListItem } from '@/types/tracker';

import { observer } from 'mobx-react-lite';

import { getPartsPerDay } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { useSprints } from '@/features/sprint/hooks/useSprints';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { formatOverdueDayAmount } from '@/features/swimlane/utils/overdueBaselineSummary';
import { decimalSeparatorFor } from '@/lib/i18n/model';
import { useRootStore } from '@/lib/layers';
import { planPatchChangeChips, planPatchChangeTone } from '@/lib/sprints/sprintPlanPatchPositionPreview';

/** Кромка слева: синий — сдвиг у того же человека, зелёный — приходит, красный — уходит с доски. */
const EDGE_CLASS: Record<PlanPatchChangeTone, string> = {
  in: 'bg-green-500 dark:bg-green-400',
  out: 'bg-red-500 dark:bg-red-400',
  shift: 'bg-blue-500 dark:bg-blue-400',
};

const CHIP_CLASS: Record<PlanPatchChangeTone, string> = {
  in: 'border-green-200 bg-green-50/95 text-green-800 dark:border-green-500/40 dark:bg-green-950/90 dark:text-green-300',
  out: 'border-red-200 bg-red-50/95 text-red-700 dark:border-red-500/40 dark:bg-red-950/90 dark:text-red-300',
  shift: 'border-blue-200 bg-blue-50/95 text-blue-700 dark:border-blue-500/40 dark:bg-blue-950/90 dark:text-blue-300',
};

interface ChipTextContext {
  developers: readonly Developer[];
  sprints: readonly SprintListItem[] | undefined;
  t: ReturnType<typeof useI18n>['t'];
  days: (cells: number) => string;
}

function chipText(chip: PlanPatchChangeChip, context: ChipTextContext): string {
  const { days, t } = context;
  switch (chip.kind) {
    case 'add':
    case 'fromBacklog':
    case 'remove':
    case 'segments':
      return t(`sprintPlanner.swimlane.planPatch.chip.${chip.kind}`);
    case 'duration':
      return t('sprintPlanner.swimlane.planPatch.chip.duration', { from: days(chip.from), to: days(chip.to) });
    case 'from': {
      const name = context.developers.find((developer) => developer.id === chip.assigneeId)?.name;
      // Короткое имя: подпись живёт на карточке шириной в день.
      return t('sprintPlanner.swimlane.planPatch.chip.from', { name: name?.split(' ')[0] ?? chip.assigneeId });
    }
    case 'move': {
      const sprint = context.sprints?.find((item) => item.id === chip.sprintId)?.name;
      return t('sprintPlanner.swimlane.planPatch.chip.move', { sprint: sprint ?? `#${chip.sprintId}` });
    }
    case 'shift':
      return t('sprintPlanner.swimlane.planPatch.chip.shift', {
        days: days(Math.abs(chip.cells)),
        sign: chip.cells > 0 ? '+' : '−',
      });
  }
}

/**
 * Вид правки агента на самой карточке: цветная кромка и подписи «+2 д», «от Гвидо», «из бэклога».
 * У призрака — что изменится, у карточки на снятие — что она уходит. Без pointer-events: drag и
 * наведение остаются у карточки.
 */
export const PlanPatchChangeChips = observer(function PlanPatchChangeChips({
  preview,
}: {
  preview: PlanPatchPositionPreview | null;
}) {
  const { language, t } = useI18n();
  const board = useSprintBoard();
  const { taskPositions } = useRootStore();
  const movesToSprint = preview?.moveToSprintId !== undefined;
  const { data: sprints } = useSprints(movesToSprint ? board.boardId : null);
  if (!preview) {
    return null;
  }
  const partsPerDay = getPartsPerDay();
  const chips = planPatchChangeChips(preview, taskPositions.positions.get(preview.taskId), partsPerDay);
  if (chips.length === 0) {
    return null;
  }
  const tone = planPatchChangeTone(chips);
  const separator = decimalSeparatorFor(language);
  const texts = chips.map((chip) =>
    chipText(chip, {
      days: (cells) => formatOverdueDayAmount(cells, partsPerDay, separator),
      developers: board.developers,
      sprints,
      t,
    })
  );
  return (
    <>
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-y-1 left-0 z-[2] w-1 rounded-full ${EDGE_CLASS[tone]}`}
      />
      <span
        aria-label={t('sprintPlanner.swimlane.planPatch.chip.listAria', { list: texts.join(', ') })}
        className="pointer-events-none absolute right-1.5 bottom-1.5 z-[2] flex max-w-[calc(100%-0.75rem)] justify-end gap-1 overflow-hidden"
        data-plan-patch-chips=""
        role="img"
      >
        {texts.map((text) => (
          <span
            key={text}
            className={`shrink-0 rounded border px-1 text-[10px] leading-4 font-semibold whitespace-nowrap tabular-nums ${CHIP_CLASS[tone]}`}
          >
            {text}
          </span>
        ))}
      </span>
    </>
  );
});
