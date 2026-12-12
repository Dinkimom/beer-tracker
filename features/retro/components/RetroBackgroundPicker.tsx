'use client';

import * as Popover from '@radix-ui/react-popover';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { OVERLAY_FLOATING_ANIMATION } from '@/components/overlayAnimationClasses';
import { wrapWithTextTooltip } from '@/components/TextTooltip';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_MENU_GLASS_SHELL } from '@/features/context-menu/contextMenuClasses';
import { sprintPlannerGlassIconButtonClassName } from '@/features/sprint/components/SprintPlanner/components/sprintPlannerTimerStyles';
import { RETRO_BACKGROUNDS, type RetroBackground } from '@/lib/retro/retroBoardShared';

interface RetroBackgroundPickerProps {
  value: RetroBackground | null;
  onChange: (background: RetroBackground | null) => void;
}

const SOLID_COUNT = 6;
const GROUPS = [
  { backgrounds: RETRO_BACKGROUNDS.slice(0, SOLID_COUNT), titleKey: 'retro.background.colors' },
  { backgrounds: RETRO_BACKGROUNDS.slice(SOLID_COUNT), titleKey: 'retro.background.gradients' },
] as const;

const TILE_CLASS =
  'relative flex h-10 cursor-pointer items-center justify-center rounded-md border text-gray-800 transition-all duration-200 hover:brightness-95 active:scale-[0.98] active:brightness-90 dark:text-gray-100 dark:hover:brightness-125 dark:active:brightness-150';
const TILE_IDLE_BORDER = 'border-black/10 dark:border-white/15';
const TILE_SELECTED_BORDER = 'border-blue-600 dark:border-blue-400';
const GROUP_TITLE_CLASS = 'mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ds-text-muted';
const TRIGGER_OPEN_CLASS = '!bg-black/10 !text-gray-800 dark:!bg-white/10 dark:!text-gray-100';

/** Кнопка шапки ретро и панель выбора фона доски: обычный фон темы, заливки, градиенты. */
export function RetroBackgroundPicker({ onChange, value }: RetroBackgroundPickerProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const title = t('retro.background.title');
  const defaultSelected = value === null;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {wrapWithTextTooltip(
        <Popover.Trigger asChild>
          <button
            aria-label={title}
            className={`${sprintPlannerGlassIconButtonClassName()} ${open ? TRIGGER_OPEN_CLASS : ''}`}
            type="button"
          >
            <Icon className="h-4 w-4 shrink-0" name="image" />
          </button>
        </Popover.Trigger>,
        title
      )}
      <Popover.Portal>
        <Popover.Content
          align="end"
          className={`w-64 p-3 outline-none ${FLOATING_MENU_GLASS_SHELL} ${OVERLAY_FLOATING_ANIMATION}`}
          collisionPadding={8}
          sideOffset={6}
          style={{ zIndex: ZIndex.modal }}
        >
          <div aria-label={title} className="relative flex flex-col gap-3" role="radiogroup">
            <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h2>
            <button
              aria-checked={defaultSelected}
              className={`${TILE_CLASS} h-8 gap-1.5 bg-white text-xs font-medium dark:bg-ds-surface-header ${
                defaultSelected ? TILE_SELECTED_BORDER : TILE_IDLE_BORDER
              }`}
              role="radio"
              type="button"
              onClick={() => onChange(null)}
            >
              {defaultSelected ? <Icon className="h-3.5 w-3.5 shrink-0" name="check" /> : null}
              {t('retro.background.default')}
            </button>
            {GROUPS.map((group) => (
              <div key={group.titleKey}>
                <div className={GROUP_TITLE_CLASS}>{t(group.titleKey)}</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {group.backgrounds.map((background) => {
                    const selected = background === value;
                    const label = t(`retro.background.names.${background}`);
                    return (
                      <button
                        key={background}
                        aria-checked={selected}
                        aria-label={label}
                        className={`${TILE_CLASS} retro-bg-${background} ${
                          selected ? TILE_SELECTED_BORDER : TILE_IDLE_BORDER
                        }`}
                        role="radio"
                        title={label}
                        type="button"
                        onClick={() => onChange(background)}
                      >
                        {selected ? <Icon className="h-4 w-4" name="check" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
