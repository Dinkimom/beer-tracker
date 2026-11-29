import type { IssueResponse, Task } from '@/types';
import type { ChecklistItem } from '@/types/tracker';
import type { QueryClient } from '@tanstack/react-query';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { mergeTaskInfoSidebarDetail } from '@/features/task/components/TaskInfoSidebar/mergeTaskInfoSidebarDetail';
import { getIssue, updateChecklistItem } from '@/lib/api/issues';

interface TaskInfoSavedFields {
  description?: string;
  name?: string;
}

const NO_CHECKLIST: ChecklistItem[] = [];

export function issueDetailQueryKey(issueKey: string) {
  return ['issue-detail', issueKey] as const;
}

export function patchIssueDetailQueryFields(
  queryClient: QueryClient,
  issueKey: string,
  fields: TaskInfoSavedFields
): void {
  const queryKey = issueDetailQueryKey(issueKey);
  queryClient.cancelQueries({ queryKey }).catch(() => undefined);
  queryClient.setQueryData<IssueResponse>(queryKey, (old) => {
    if (!old) {
      return old;
    }
    return {
      ...old,
      ...(fields.description !== undefined ? { description: fields.description } : {}),
      ...(fields.name !== undefined ? { summary: fields.name } : {}),
    };
  });
}

/** Отметка пункта чеклиста в кэше детального ответа; счётчик «выполнено» пересчитывается. */
function patchIssueDetailChecklistItem(
  queryClient: QueryClient,
  issueKey: string,
  itemId: string,
  checked: boolean
): void {
  queryClient.setQueryData<IssueResponse>(issueDetailQueryKey(issueKey), (old) => {
    if (!old) {
      return old;
    }
    const checklistItems = old.checklistItems.map((item) => (item.id === itemId ? { ...item, checked } : item));
    return { ...old, checklistDone: checklistItems.filter((item) => item.checked).length, checklistItems };
  });
}

export function applyTaskInfoSavedFields(task: Task, saved: TaskInfoSavedFields): Task {
  if (saved.description === undefined && saved.name === undefined) {
    return task;
  }
  return {
    ...task,
    ...(saved.description !== undefined ? { description: saved.description } : {}),
    ...(saved.name !== undefined ? { name: saved.name } : {}),
  };
}

export function useTaskInfoSidebarDetailTask(task: Task): {
  applySavedFields: (fields: TaskInfoSavedFields) => void;
  checklistItems: ChecklistItem[];
  isDescriptionLoading: boolean;
  /** Отметить пункт чеклиста в трекере. Отметка видна сразу; `false` — трекер отказал, отметка возвращена. */
  toggleChecklistItem: (itemId: string, checked: boolean) => Promise<boolean>;
  task: Task;
} {
  const queryClient = useQueryClient();
  const [savedFields, setSavedFields] = useState<TaskInfoSavedFields>({});
  const [savedFieldsTaskId, setSavedFieldsTaskId] = useState(task.id);
  if (task.id !== savedFieldsTaskId) {
    setSavedFieldsTaskId(task.id);
    setSavedFields({});
  }
  const overlay = task.id === savedFieldsTaskId ? savedFields : {};

  const needsDetail =
    !task.isLocalTask && task.description === undefined && overlay.description === undefined;
  const { data, isFetched, isPending } = useQuery({
    // Чеклист есть только в детальном ответе — запрос нужен и задаче с уже известным описанием.
    enabled: !task.isLocalTask && Boolean(task.id),
    queryFn: () => getIssue(task.id),
    queryKey: issueDetailQueryKey(task.id),
    staleTime: 60 * 1000,
  });

  const applySavedFields = useCallback(
    (fields: TaskInfoSavedFields) => {
      patchIssueDetailQueryFields(queryClient, task.id, fields);
      setSavedFields((prev) => ({ ...prev, ...fields }));
    },
    [queryClient, task.id]
  );

  const toggleChecklistItem = useCallback(
    async (itemId: string, checked: boolean) => {
      patchIssueDetailChecklistItem(queryClient, task.id, itemId, checked);
      const saved = await updateChecklistItem(task.id, itemId, checked);
      if (!saved) {
        patchIssueDetailChecklistItem(queryClient, task.id, itemId, !checked);
      }
      return saved;
    },
    [queryClient, task.id]
  );

  return {
    applySavedFields,
    checklistItems: data?.checklistItems ?? NO_CHECKLIST,
    isDescriptionLoading: needsDetail && isPending,
    task: applyTaskInfoSavedFields(mergeTaskInfoSidebarDetail(task, data, isFetched), overlay),
    toggleChecklistItem,
  };
}
