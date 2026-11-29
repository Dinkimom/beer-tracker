'use client';

import type { TaskInfoActivityItem } from '@/features/task/components/TaskInfoSidebar/taskInfoActivity';
import type { Developer } from '@/types';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { Avatar, getAvatarVariantForDeveloper } from '@/components/Avatar';
import { useI18n } from '@/contexts/LanguageContext';
import { formatTaskInfoDateTime } from '@/features/task/components/TaskInfoSidebar/taskInfoSidebarFormatters';
import { intlLocaleFor } from '@/lib/i18n/model';
import { getInitials } from '@/utils/displayUtils';

interface TaskInfoSidebarActivityItemProps {
  developers: readonly Developer[];
  item: TaskInfoActivityItem;
}

const COMMENT_TEXT_CLASS =
  'mt-1 break-words text-sm leading-relaxed text-gray-800 dark:text-gray-100 [&_a]:break-all [&_a]:text-blue-600 [&_a]:hover:underline dark:[&_a]:text-blue-400 [&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs dark:[&_code]:bg-gray-700 [&_li]:my-0.5 [&_ol]:mb-2 [&_ol]:ml-4 [&_ol]:list-decimal [&_p:last-child]:mb-0 [&_p]:mb-2 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-gray-100 [&_pre]:p-2 dark:[&_pre]:bg-gray-700 [&_ul]:mb-2 [&_ul]:ml-4 [&_ul]:list-disc';

/** Запись ленты задачи: комментарий текстом или изменение полей строками «поле: было → стало». */
export function TaskInfoSidebarActivityItem({ developers, item }: TaskInfoSidebarActivityItemProps) {
  const { language, t } = useI18n();
  const developer = developers.find((entry) => entry.id === item.author.id);
  const authorName = developer?.name ?? item.author.name;
  const when = formatTaskInfoDateTime(item.at, intlLocaleFor(language), {
    todayAt: (time) => t('sprintPlanner.taskInfo.dateTodayAt', { time }),
    yesterdayAt: (time) => t('sprintPlanner.taskInfo.dateYesterdayAt', { time }),
  });

  return (
    <li className="flex items-start gap-2.5 py-2.5" data-task-info-activity={item.kind}>
      <Avatar
        avatarUrl={developer?.avatarUrl}
        initials={getInitials(authorName)}
        initialsVariant={developer ? getAvatarVariantForDeveloper(developer) : 'default'}
        size="md"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{authorName}</span>
          {when ? <span className="text-xs tabular-nums text-ds-text-muted">{when}</span> : null}
        </div>
        {item.kind === 'comment' ? (
          <div className={COMMENT_TEXT_CLASS}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.text}</ReactMarkdown>
          </div>
        ) : (
          <ul className="mt-1 space-y-0.5 text-sm">
            {item.changes.map((change) => (
              <li key={change.field} className="break-words text-gray-800 dark:text-gray-100">
                <span className="text-ds-text-muted">{change.field}: </span>
                <span className={change.from ? 'line-through decoration-gray-400' : 'text-ds-text-muted'}>
                  {change.from || '—'}
                </span>
                <span aria-hidden className="px-1 text-ds-text-muted">
                  →
                </span>
                <span className={change.to ? 'font-medium' : 'text-ds-text-muted'}>{change.to || '—'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
