'use client';

import type { TaskInfoFieldRow } from '@/features/task/components/TaskInfoSidebar/taskInfoFieldRows';

import { observer } from 'mobx-react-lite';

import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { TaskInfoSidebarFieldValue } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarFieldValue';

interface TaskInfoSidebarFieldRowsProps {
  rows: readonly TaskInfoFieldRow[];
}

/** Строки «подпись — значение». Фото людей — у сотрудников доски с тем же id. */
export const TaskInfoSidebarFieldRows = observer(function TaskInfoSidebarFieldRows({
  rows,
}: TaskInfoSidebarFieldRowsProps) {
  const { developers } = useSprintBoard();

  return (
    <dl className="text-sm">
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[clamp(7rem,36%,11rem)_minmax(0,1fr)] items-start gap-x-3 py-1.5"
          data-task-info-field={row.id}
        >
          <dt className="min-w-0 break-words text-ds-text-muted">{row.label}</dt>
          <dd className="min-w-0 font-medium text-gray-800 dark:text-gray-100">
            <TaskInfoSidebarFieldValue developers={developers} value={row.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
});
