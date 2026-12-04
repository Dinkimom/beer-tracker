import type { DemoFixtureState } from './demoFixtureSeed';
import type { Developer, Task } from '@/types';

/**
 * Нагрузочный вариант демо (`/demo/planner?fixture=load`): большая доска для замеров скорости отрисовки —
 * масштаб, прокрутка, ресайз (`e2e/perf`). Короткие названия, много людей, карточек и связей между ними.
 */
export const LOAD_PEOPLE = 30;
/** Карточек в строке человека: два ряда по четыре (второй сдвинут на часть дня — раскладка кладёт его ниже). */
const LOAD_CARDS_PER_PERSON = 8;
const CARDS_PER_LAYER = 4;
/** Длина карточки в частях дня (3 части = день); четыре карточки занимают 10 дней спринта. */
const CARD_PARTS = 7;

function loadPeople(): Developer[] {
  return Array.from({ length: LOAD_PEOPLE }, (_, index) => ({
    email: `load-${index}@demo.local`,
    id: `demo-load-${index}`,
    name: `Load person ${index + 1}`,
    platforms: ['back'],
    role: 'developer',
    roleTitle: 'Backend Engineer',
  }));
}

function loadTaskId(person: number, card: number): string {
  return `LOAD-${person * LOAD_CARDS_PER_PERSON + card + 1}`;
}

/** Применяет нагрузочный вариант к свежему сиду (мутирует и возвращает его). */
export function applyDemoLoadVariant(state: DemoFixtureState): DemoFixtureState {
  const people = loadPeople();
  const template = state.tasks.find((task) => task.type !== 'goal') ?? state.tasks[0];
  const tasks: Task[] = [];
  people.forEach((person, p) => {
    for (let c = 0; c < LOAD_CARDS_PER_PERSON; c++) {
      const id = loadTaskId(p, c);
      tasks.push({
        ...template,
        assignee: person.id,
        assigneeName: person.name,
        id,
        name: `Load task ${id}`,
        originalStatus: 'open',
        originalStatusDisplay: 'Open',
        parent: undefined,
        qaEngineer: undefined,
        qaEngineerName: undefined,
        status: 'todo',
        statusTypeKey: 'new',
        storyPoints: (c % 5) + 1,
        testPoints: c % 3,
      });
      const slot = c % CARDS_PER_LAYER;
      const start = slot * CARD_PARTS + Math.floor(c / CARDS_PER_LAYER);
      state.positions.push({
        assignee_id: person.id,
        duration: CARD_PARTS,
        start_day: Math.floor(start / 3),
        start_part: start % 3,
        task_id: id,
      });
    }
  });
  state.tasks.push(...tasks);
  state.developers.push(...people);
  // Цепочка внутри каждого слоя и связь с соседней строкой: стрелки и короткие, и через строки.
  for (let p = 0; p < LOAD_PEOPLE; p++) {
    for (let c = 0; c < LOAD_CARDS_PER_PERSON; c++) {
      if (c % CARDS_PER_LAYER < CARDS_PER_LAYER - 1) {
        state.links.push({ from_task_id: loadTaskId(p, c), id: `load-link-${p}-${c}`, to_task_id: loadTaskId(p, c + 1) });
      }
    }
    if (p + 1 < LOAD_PEOPLE) {
      state.links.push({ from_task_id: loadTaskId(p, 0), id: `load-link-${p}-down`, to_task_id: loadTaskId(p + 1, 2) });
    }
  }
  return state;
}
