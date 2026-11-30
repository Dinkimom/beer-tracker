import type { Developer, Task, TaskPosition } from '@/types';

import {
  buildPositionedTasksForDeveloper,
  computeSwimlanePointTotals,
  type SwimlanePointTotals,
} from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';
import { shouldCountTaskForParticipantVolume } from '@/lib/pointsUtils';

/** Ключ «ничьих» карточек: стоят в строке, которая не человек доски (общая строка команды). */
export const UNASSIGNED_LOAD_KEY = '__unassigned__';

export interface PersonLoad {
  /** Id человека доски или `UNASSIGNED_LOAD_KEY`. */
  key: string;
  /** Человек доски; у «ничьих» карточек его нет. */
  person: Developer | null;
  /** Карточки, которые вошли в объём. */
  taskIds: ReadonlySet<string>;
  /** Тот же расчёт, что в шапке строки человека в виде «по людям». */
  totals: SwimlanePointTotals;
}

export interface PeopleLoad {
  byKey: ReadonlyMap<string, PersonLoad>;
  /** Люди доски в её порядке, включая тех, у кого карточек нет. */
  people: PersonLoad[];
  /** Карточки вне строк людей; null — таких нет. */
  unassigned: PersonLoad | null;
}

function loadOf(
  key: string,
  person: Developer | null,
  positioned: Array<{ position: TaskPosition; task: Task }>
): PersonLoad {
  return {
    key,
    person,
    taskIds: new Set(
      positioned.filter(({ task }) => shouldCountTaskForParticipantVolume(task)).map(({ task }) => task.id)
    ),
    totals: computeSwimlanePointTotals(positioned),
  };
}

/**
 * Сколько работы спринта стоит у каждого человека. Чья карточка — решает строка, куда она поставлена
 * (`position.assignee`), как в виде «по людям»: режим «по фичам» раскладывает те же позиции по фичам,
 * и нагрузка человека собирается из разных строк.
 */
export function computePeopleLoad(input: {
  developers: readonly Developer[];
  positions: Map<string, TaskPosition>;
  tasksMap: Map<string, Task>;
}): PeopleLoad {
  const { developers, positions, tasksMap } = input;
  const people = developers.map((person) =>
    loadOf(person.id, person, buildPositionedTasksForDeveloper(person.id, positions, tasksMap))
  );
  const personIds = new Set(developers.map((person) => person.id));
  const strayPositions = new Map<string, TaskPosition>();
  positions.forEach((position, taskId) => {
    if (!personIds.has(position.assignee)) {
      strayPositions.set(taskId, { ...position, assignee: UNASSIGNED_LOAD_KEY });
    }
  });
  const stray = loadOf(
    UNASSIGNED_LOAD_KEY,
    null,
    buildPositionedTasksForDeveloper(UNASSIGNED_LOAD_KEY, strayPositions, tasksMap)
  );
  const unassigned = stray.taskIds.size > 0 ? stray : null;
  const byKey = new Map(people.map((load) => [load.key, load]));
  if (unassigned) {
    byKey.set(unassigned.key, unassigned);
  }
  return { byKey, people, unassigned };
}
