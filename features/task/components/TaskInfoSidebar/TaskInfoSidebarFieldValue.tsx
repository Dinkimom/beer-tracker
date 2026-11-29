'use client';

import type { TaskInfoFieldValue } from '@/features/task/components/TaskInfoSidebar/taskInfoFieldRows';
import type { Developer } from '@/types';

import { Avatar, getAvatarVariantForDeveloper } from '@/components/Avatar';
import { IssueTypeIcon } from '@/components/IssueTypeIcon';
import { PriorityIcon } from '@/components/PriorityIcon';
import { useI18n } from '@/contexts/LanguageContext';
import { getInitials } from '@/utils/displayUtils';

interface TaskInfoSidebarFieldValueProps {
  developers: readonly Developer[];
  value: TaskInfoFieldValue;
}

const WITH_ICON_CLASS = 'flex min-w-0 items-center gap-1.5';

/** Значение строки панели задачи. Длинный текст переносится, а не обрезается: панель — место, где его читают. */
export function TaskInfoSidebarFieldValue({ developers, value }: TaskInfoSidebarFieldValueProps) {
  const { t } = useI18n();

  switch (value.kind) {
    case 'empty':
      return (
        <span className="text-ds-text-muted">
          <span aria-hidden>—</span>
          <span className="sr-only">{t('sprintPlanner.taskInfo.notSet')}</span>
        </span>
      );
    case 'link':
      return (
        <a
          className="break-all text-blue-600 hover:underline dark:text-blue-400"
          href={value.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {value.url}
        </a>
      );
    case 'priority':
      return (
        <span className={WITH_ICON_CLASS}>
          <PriorityIcon className="h-4 w-4 shrink-0" priority={value.text} />
          <span className="min-w-0 break-words">{value.text}</span>
        </span>
      );
    case 'type':
      return (
        <span className={WITH_ICON_CLASS}>
          <IssueTypeIcon className="h-4 w-4 shrink-0" type={value.text} />
          <span className="min-w-0 break-words">{value.text}</span>
        </span>
      );
    case 'tags':
      return (
        <span className="flex flex-wrap gap-1">
          {value.tags.map((tag) => (
            <span
              key={tag}
              className="max-w-full truncate rounded border border-gray-300 px-1.5 py-0.5 text-xs font-medium text-gray-700 dark:border-gray-500 dark:text-gray-200"
            >
              {tag}
            </span>
          ))}
        </span>
      );
    case 'users':
      return (
        <span className="flex flex-col gap-1">
          {value.users.map((user) => {
            const developer = developers.find((item) => item.id === user.id);
            return (
              <span key={user.id} className={WITH_ICON_CLASS}>
                <Avatar
                  avatarUrl={developer?.avatarUrl}
                  initials={getInitials(developer?.name ?? user.name)}
                  initialsVariant={developer ? getAvatarVariantForDeveloper(developer) : 'default'}
                  size="xs"
                />
                <span className="min-w-0 break-words">{developer?.name ?? user.name}</span>
              </span>
            );
          })}
        </span>
      );
    default:
      return <span className="whitespace-pre-wrap break-words">{value.text}</span>;
  }
}
