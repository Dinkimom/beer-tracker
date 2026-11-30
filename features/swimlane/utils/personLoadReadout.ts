import type { SwimlanePointTotals } from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';
import type { AssigneeVelocityPoint } from '@/lib/sprints/assigneeVelocity';

import { resolveDeveloperHeaderPointsVisibility } from '@/features/swimlane/components/DeveloperHeaderPoints';
import { roundPointsForDisplay } from '@/lib/pointsUtils';

import { resolveAssigneeVelocityReadout } from './assigneeVelocityReadout';

interface PersonLoadReadout {
  /** Средний велосити в тех же очках; null — истории нет, сравнивать не с чем. */
  capacity: number | null;
  /** На сколько занято больше велосити; 0 — в пределах или сравнивать не с чем. */
  over: number;
  /** Доля занятого от велосити, 0…1 (перегруз — 1); null — велосити нет. */
  share: number | null;
  unit: 'sp' | 'tp';
  /** Сколько очков стоит у человека в спринте. */
  used: number;
}

type PersonRole = 'developer' | 'other' | 'tester' | undefined;

function loadUnit(totals: SwimlanePointTotals, role: PersonRole): 'sp' | 'tp' {
  const { showSP, showTP } = resolveDeveloperHeaderPointsVisibility(
    role,
    totals.totalSP,
    totals.totalTP,
    false,
    totals.hasVolumeTasks,
    totals.hideTestPoints
  );
  return showTP && !showSP ? 'tp' : 'sp';
}

/**
 * «Занято из велосити» для человека: очки те же, что у велосити в шапке его строки (разработчик — SP,
 * тестировщик — TP). Без истории — вид очков шапки строки и только занятое.
 */
export function resolvePersonLoadReadout(
  totals: SwimlanePointTotals,
  role: PersonRole,
  velocity: AssigneeVelocityPoint | undefined
): PersonLoadReadout {
  const velocityReadout = resolveAssigneeVelocityReadout(velocity, role, totals.hideTestPoints);
  const unit = velocityReadout?.unit ?? loadUnit(totals, role);
  const used = roundPointsForDisplay(unit === 'sp' ? totals.totalSP : totals.totalTP);
  if (!velocityReadout) {
    return { capacity: null, over: 0, share: null, unit, used };
  }
  const capacity = roundPointsForDisplay(velocityReadout.points);
  const over = roundPointsForDisplay(Math.max(0, used - capacity));
  let share = used > 0 ? 1 : 0;
  if (capacity > 0) {
    share = Math.min(1, used / capacity);
  }
  return { capacity, over, share, unit, used };
}
