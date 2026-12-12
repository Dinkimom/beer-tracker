'use client';

import * as Popover from '@radix-ui/react-popover';
import { useRef, useState, type ChangeEvent } from 'react';
import toast from 'react-hot-toast';

import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { OVERLAY_FLOATING_ANIMATION } from '@/components/overlayAnimationClasses';
import { wrapWithTextTooltip } from '@/components/TextTooltip';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_MENU_GLASS_SHELL } from '@/features/context-menu/contextMenuClasses';
import { sprintPlannerGlassIconButtonClassName } from '@/features/sprint/components/SprintPlanner/components/sprintPlannerTimerStyles';
import {
  RETRO_BACKGROUND_COLORS,
  RETRO_BACKGROUND_CUSTOM,
  RETRO_BACKGROUND_GRADIENTS,
  RETRO_BACKGROUND_PHOTOS,
  type RetroBackground,
} from '@/lib/retro/retroBoardShared';

import { retroBackgroundDataUrlFromFile } from '../retroBackgroundImageFile';

import { RetroBackgroundTile } from './RetroBackgroundTile';
import { retroBackgroundPhotoUrl } from './retroUi';

export interface RetroBackgroundActions {
  removeImage: () => void;
  select: (background: RetroBackground | null) => void;
  upload: (dataUrl: string) => void;
}

interface RetroBackgroundPickerProps {
  actions: RetroBackgroundActions;
  /** Загруженная картинка доски, если есть. */
  image: string | null;
  value: RetroBackground | null;
}

const PAINT_GROUPS = [
  { backgrounds: RETRO_BACKGROUND_COLORS, titleKey: 'retro.background.colors' },
  { backgrounds: RETRO_BACKGROUND_GRADIENTS, titleKey: 'retro.background.gradients' },
] as const;

const GRID_CLASS = 'grid grid-cols-3 gap-1.5';
const GROUP_TITLE_CLASS = 'mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ds-text-muted';
const TEXT_TILE_CLASS =
  'flex cursor-pointer items-center justify-center gap-1.5 rounded-md border text-xs font-medium text-gray-800 transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 dark:text-gray-100';
const DEFAULT_TILE_CLASS = `${TEXT_TILE_CLASS} h-8 bg-white hover:bg-gray-50 active:bg-gray-100 dark:bg-ds-surface-header dark:hover:bg-white/10 dark:active:bg-white/15`;
const UPLOAD_TILE_CLASS = `${TEXT_TILE_CLASS} h-10 border-dashed border-black/20 hover:bg-black/5 active:bg-black/10 dark:border-white/25 dark:hover:bg-white/10 dark:active:bg-white/15`;
const TRIGGER_OPEN_CLASS = '!bg-black/10 !text-gray-800 dark:!bg-white/10 dark:!text-gray-100';

/** Кнопка шапки ретро и панель выбора фона доски: обычный фон темы, заливки, градиенты, фото, своя картинка. */
export function RetroBackgroundPicker({ actions, image, value }: RetroBackgroundPickerProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const title = t('retro.background.title');
  const defaultSelected = value === null;
  const name = (background: RetroBackground) => t(`retro.background.names.${background}`);

  const uploadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    const dataUrl = await retroBackgroundDataUrlFromFile(file).catch(() => null);
    setUploading(false);
    if (dataUrl) actions.upload(dataUrl);
    else toast.error(t('retro.background.uploadFailed'));
  };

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
              className={`${DEFAULT_TILE_CLASS} ${
                defaultSelected ? 'border-blue-600 dark:border-blue-400' : 'border-black/10 dark:border-white/15'
              }`}
              role="radio"
              type="button"
              onClick={() => actions.select(null)}
            >
              {defaultSelected ? <Icon className="h-3.5 w-3.5 shrink-0" name="check" /> : null}
              {t('retro.background.default')}
            </button>
            {PAINT_GROUPS.map((group) => (
              <div key={group.titleKey}>
                <div className={GROUP_TITLE_CLASS}>{t(group.titleKey)}</div>
                <div className={GRID_CLASS}>
                  {group.backgrounds.map((background) => (
                    <RetroBackgroundTile
                      key={background}
                      className={`retro-bg-${background}`}
                      label={name(background)}
                      selected={background === value}
                      onSelect={() => actions.select(background)}
                    />
                  ))}
                </div>
              </div>
            ))}
            <div>
              <div className={GROUP_TITLE_CLASS}>{t('retro.background.photos')}</div>
              <div className={GRID_CLASS}>
                {RETRO_BACKGROUND_PHOTOS.map((photo) => (
                  <RetroBackgroundTile
                    key={photo}
                    className=""
                    label={name(photo)}
                    selected={photo === value}
                    style={{ backgroundImage: `url("${retroBackgroundPhotoUrl(photo, 'thumb')}")` }}
                    onSelect={() => actions.select(photo)}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className={GROUP_TITLE_CLASS}>{t('retro.background.custom')}</div>
              <div className={GRID_CLASS}>
                {image ? (
                  <div className="relative">
                    <RetroBackgroundTile
                      className=""
                      label={name(RETRO_BACKGROUND_CUSTOM)}
                      selected={value === RETRO_BACKGROUND_CUSTOM}
                      style={{ backgroundImage: `url("${image}")` }}
                      onSelect={() => actions.select(RETRO_BACKGROUND_CUSTOM)}
                    />
                    <HeaderIconButton
                      className="absolute -right-1.5 -top-1.5 !h-5 !w-5 !rounded-full border border-gray-200 !bg-white shadow-sm dark:border-gray-600 dark:!bg-gray-800"
                      size="sm"
                      title={t('retro.background.removeImage')}
                      tone="danger"
                      onClick={actions.removeImage}
                    >
                      <Icon className="h-3 w-3" name="x" />
                    </HeaderIconButton>
                  </div>
                ) : null}
                <button
                  className={`${UPLOAD_TILE_CLASS} ${image ? 'col-span-2' : 'col-span-3'}`}
                  disabled={uploading}
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" name={uploading ? 'spinner' : 'plus'} />
                  {t(image ? 'retro.background.replace' : 'retro.background.upload')}
                </button>
              </div>
              <input
                ref={fileInputRef}
                accept="image/*"
                aria-label={t('retro.background.upload')}
                className="hidden"
                type="file"
                onChange={uploadFile}
              />
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
