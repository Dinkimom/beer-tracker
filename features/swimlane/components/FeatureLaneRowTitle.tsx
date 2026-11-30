'use client';

import { useState } from 'react';

import { Input } from '@/components/Input';
import { IssueTypeIcon } from '@/components/IssueTypeIcon';
import { OverflowTooltip, useIsOverflowing } from '@/components/OverflowTooltip';
import { TextTooltip } from '@/components/TextTooltip';
import { useIssueTrackerIssueWebUrl } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';

interface FeatureLaneRowTitleProps {
  issueKey: string | null;
  issueType?: string | null;
  /** Сколько строк занимает название в шапке строки (по её высоте); по умолчанию три. */
  maxLines?: number;
  title: string;
  variant?: 'header' | 'list';
  onRename?: (name: string) => void;
}

const FEATURE_LANE_TITLE_ROW_CLASS = 'flex min-w-0 w-full items-center gap-1.5';
/**
 * Шапка строки: иконка, ключ и название идут одним текстом на всю ширину колонки — название
 * продолжается под ключом, а не жмётся в столбик справа от него. Число строк — по высоте строки.
 */
const HEADER_MULTILINE_TITLE_CLASS =
  'block min-w-0 w-full line-clamp-3 [overflow-wrap:anywhere] text-sm font-bold leading-tight text-gray-900 dark:text-gray-100';
/** Одна высота названия и инпута — иначе счётчик SP/TP прыгает при клике. */
const FEATURE_LANE_RENAME_ROW_CLASS = `${FEATURE_LANE_TITLE_ROW_CLASS} min-h-7`;
const FEATURE_LANE_RENAME_TITLE_CLASS =
  'box-border flex h-7 min-h-7 items-center border border-transparent px-1.5';
const FEATURE_LANE_RENAME_INPUT_CLASS =
  '!h-7 !min-h-7 !min-w-0 flex-1 !px-1.5';

function resolveFeatureLaneRowTitleClasses(
  variant: 'header' | 'list',
  /** Иконка и ключ стоят в тексте названия: отступ у них свой, а не `gap` строки. */
  inline: boolean
): {
  iconClassName: string;
  keyClassName: string;
  /** Ключ без ссылки — у трекера нет веб-интерфейса (встроенный). */
  plainKeyClassName: string;
  titleClassName: string;
} {
  if (variant === 'list') {
    return {
      iconClassName: 'self-center',
      keyClassName:
        'shrink-0 cursor-pointer text-sm font-medium text-blue-600 hover:underline dark:text-blue-400',
      plainKeyClassName: 'shrink-0 text-sm font-medium text-gray-500 dark:text-gray-400',
      titleClassName: 'min-w-0 flex-1 truncate text-sm text-gray-700 dark:text-gray-300',
    };
  }
  const gap = inline ? ' mr-1.5' : '';
  return {
    iconClassName: inline ? 'mr-1.5 align-text-bottom' : 'self-center',
    keyClassName: `shrink-0 cursor-pointer text-sm font-bold leading-tight text-blue-600 hover:underline dark:text-blue-400${gap}`,
    plainKeyClassName: `shrink-0 text-sm font-bold leading-tight text-gray-500 dark:text-gray-400${gap}`,
    titleClassName:
      'min-w-0 flex-1 truncate text-sm font-bold leading-tight text-gray-900 dark:text-gray-100',
  };
}

const FEATURE_LANE_ROW_TYPE_I18N: Record<string, string> = {
  draft: 'sprintPlanner.featureLanes.rowTypeDraft',
  epic: 'sprintPlanner.featureLanes.rowTypeEpic',
  story: 'sprintPlanner.featureLanes.rowTypeStory',
};

function featureLaneRowTypeTitle(
  issueType: string | null | undefined,
  t: (key: string) => string
): string | undefined {
  if (!issueType) {
    return undefined;
  }
  const i18nKey = FEATURE_LANE_ROW_TYPE_I18N[issueType];
  return i18nKey ? t(i18nKey) : issueType;
}

export function FeatureLaneRowTitle({
  issueKey,
  issueType,
  maxLines = 3,
  onRename,
  title,
  variant = 'header',
}: FeatureLaneRowTitleProps) {
  const { t } = useI18n();
  const issueUrl = useIssueTrackerIssueWebUrl(issueKey ?? '');
  const [draft, setDraft] = useState(title);
  const [editing, setEditing] = useState(false);
  const typeTitle = featureLaneRowTypeTitle(issueType, t);
  const multiline = variant === 'header' && !onRename;
  const { iconClassName, keyClassName, plainKeyClassName, titleClassName } =
    resolveFeatureLaneRowTitleClasses(variant, multiline);
  const [titleBoxRef, titleClipped] = useIsOverflowing();
  const typeIcon = issueType ? (
    <TextTooltip content={typeTitle}>
      <span className={`inline-flex h-4 w-4 shrink-0 items-center justify-center leading-none ${iconClassName}`}>
        <IssueTypeIcon className="h-4 w-4" type={issueType} />
      </span>
    </TextTooltip>
  ) : null;

  const commitRename = () => {
    const next = draft.trim();
    setEditing(false);
    if (next && next !== title) {
      onRename?.(next);
    } else {
      setDraft(title);
    }
  };

  const titleNode = onRename ? (
    <TextTooltip content={t('sprintPlanner.featureLanes.renameRow')}>
    <button
      className={`${titleClassName} ${FEATURE_LANE_RENAME_TITLE_CLASS} cursor-text rounded-md text-left transition-all duration-200 hover:bg-black/5 hover:underline active:scale-[0.99] active:bg-black/10 dark:hover:bg-white/10 dark:active:bg-white/15`}
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        setDraft(title);
        setEditing(true);
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <span className="min-w-0 truncate">{title}</span>
    </button>
    </TextTooltip>
  ) : (
    <OverflowTooltip content={title}>
      <span className={titleClassName}>{title}</span>
    </OverflowTooltip>
  );

  if (editing && onRename) {
    return (
      <span className={FEATURE_LANE_RENAME_ROW_CLASS}>
        {typeIcon}
        <Input
          aria-label={t('sprintPlanner.featureLanes.renameRow')}
          autoFocus
          className={FEATURE_LANE_RENAME_INPUT_CLASS}
          size="sm"
          value={draft}
          onBlur={commitRename}
          onChange={(event) => setDraft(event.target.value)}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              commitRename();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              setDraft(title);
              setEditing(false);
            }
          }}
          onMouseDown={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        />
      </span>
    );
  }

  const keyNode = (
    <>
      {issueKey && !issueUrl ? <span className={plainKeyClassName}>{issueKey}</span> : null}
      {issueKey && issueUrl ? (
        <TextTooltip content={t('sprintPlanner.occupancy.openInTracker', { key: issueKey })}>
        <a
          className={keyClassName}
          href={issueUrl}
          rel="noopener noreferrer"
          target="_blank"
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {issueKey}
        </a>
        </TextTooltip>
      ) : null}
    </>
  );

  if (multiline) {
    return (
      <span
        ref={titleBoxRef}
        className={HEADER_MULTILINE_TITLE_CLASS}
        style={{ WebkitLineClamp: maxLines }}
      >
        {typeIcon}
        {keyNode}
        {/* Подсказка — на названии, а не на всём блоке: у иконки и ключа свои. */}
        <TextTooltip content={title} disabled={!titleClipped}>
          <span>{title}</span>
        </TextTooltip>
      </span>
    );
  }

  if (!typeIcon && !issueKey) {
    return titleNode;
  }

  return (
    <span className={onRename ? FEATURE_LANE_RENAME_ROW_CLASS : FEATURE_LANE_TITLE_ROW_CLASS}>
      {typeIcon}
      {keyNode}
      {titleNode}
    </span>
  );
}
