import type { IssueChangelogWithComments } from '@/types/tracker';

export type TaskInfoActivityFilter = 'all' | 'comments' | 'history';

interface TaskInfoActivityAuthor {
  id: string;
  name: string;
}

interface TaskInfoFieldChange {
  field: string;
  from: string;
  to: string;
}

export type TaskInfoActivityItem =
  | { at: string; author: TaskInfoActivityAuthor; changes: TaskInfoFieldChange[]; id: string; kind: 'change' }
  | { at: string; author: TaskInfoActivityAuthor; id: string; kind: 'comment'; text: string };

/** Значение поля из журнала: трекер отдаёт объект с подписью, строку, число или список. */
function changeValueText(value: unknown): string {
  if (value == null) {
    return '';
  }
  if (Array.isArray(value)) {
    return value.map(changeValueText).filter(Boolean).join(', ');
  }
  if (typeof value !== 'object') {
    return String(value).trim();
  }
  const record = value as Record<string, unknown>;
  const label = [record.display, record.name, record.key, record.id].find(
    (item) => (typeof item === 'string' && item.trim()) || typeof item === 'number'
  );
  return label == null ? '' : String(label).trim();
}

function author(
  source: { display?: string; id?: string } | undefined,
  unknownAuthor: string
): TaskInfoActivityAuthor {
  const id = source?.id?.trim() ?? '';
  return { id, name: source?.display?.trim() || id || unknownAuthor };
}

/**
 * Лента «Активность» панели задачи: комментарии и изменения полей одним списком, новые сверху.
 * Запись журнала без изменённых полей (или где значение не поменялось) в ленту не идёт.
 */
export function buildTaskInfoActivity(
  data: IssueChangelogWithComments,
  filter: TaskInfoActivityFilter,
  unknownAuthor: string
): TaskInfoActivityItem[] {
  const items: TaskInfoActivityItem[] = [];
  if (filter !== 'history') {
    for (const comment of data.comments) {
      const text = comment.text?.trim() ?? '';
      if (text) {
        items.push({
          at: comment.createdAt,
          author: author(comment.createdBy, unknownAuthor),
          id: `comment-${comment.id}-${comment.createdAt}`,
          kind: 'comment',
          text,
        });
      }
    }
  }
  if (filter !== 'comments') {
    for (const entry of data.changelog) {
      const changes = (entry.fields ?? [])
        .map((change) => ({
          field: change.field.display?.trim() || change.field.id,
          from: changeValueText(change.from),
          to: changeValueText(change.to),
        }))
        .filter((change) => change.from !== change.to);
      if (changes.length > 0) {
        items.push({
          at: entry.updatedAt,
          author: author(entry.createdBy, unknownAuthor),
          changes,
          id: `change-${entry.id}`,
          kind: 'change',
        });
      }
    }
  }
  return items.sort((left, right) => new Date(right.at).getTime() - new Date(left.at).getTime());
}
