'use client';

import { Avatar, type AvatarInitialsVariant } from '@/components/Avatar';
import { TextTooltip } from '@/components/TextTooltip';
import { getDisplayShortName } from '@/utils/displayUtils';

interface TaskCardFeatureLaneAssigneeChipProps {
  assigneeAvatarUrl?: string | null;
  assigneeAvatarVariant: AvatarInitialsVariant;
  assigneeInitials: string;
  assigneeLabel: string;
  /** На заметке цвет текста задаёт палитра листа (inline `color` карточки), а не тема. */
  inheritTextColor?: boolean;
}

/**
 * Исполнитель в подвале: аватар слева от «Имя Ф.». К краю его прижимает группа подвала, не сам чип:
 * в режиме «по фичам» он стоит в левой группе, рядом со статусом.
 */
export function TaskCardFeatureLaneAssigneeChip({
  assigneeAvatarUrl,
  assigneeAvatarVariant,
  assigneeInitials,
  assigneeLabel,
  inheritTextColor = false,
}: TaskCardFeatureLaneAssigneeChipProps) {
  return (
    <TextTooltip content={assigneeLabel}>
    <span
      className={`flex min-w-0 max-w-full items-center gap-1 text-[10px] font-medium leading-tight ${
        inheritTextColor ? 'text-inherit' : 'text-gray-700 dark:text-gray-200'
      }`}
    >
      <Avatar
        avatarUrl={assigneeAvatarUrl}
        className="shrink-0"
        initials={assigneeInitials}
        initialsVariant={assigneeAvatarVariant}
        size="2xs"
      />
      <span className="min-w-0 truncate">{getDisplayShortName(assigneeLabel)}</span>
    </span>
    </TextTooltip>
  );
}
