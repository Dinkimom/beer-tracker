'use client';

import type { CSSProperties } from 'react';

import { Icon } from '@/components/Icon';

interface RetroBackgroundTileProps {
  /** Краска плитки: класс фона (`retro-bg-*`) или раскладка картинки. */
  className: string;
  label: string;
  selected: boolean;
  style?: CSSProperties;
  onSelect: () => void;
}

const TILE_CLASS =
  'relative flex h-10 w-full cursor-pointer items-center justify-center rounded-md border bg-cover bg-center transition-all duration-200 hover:brightness-95 active:scale-[0.98] active:brightness-90 dark:hover:brightness-125 dark:active:brightness-150';

/** Плитка фона в панели выбора. Отметка выбора — на своей подложке: читается и на пастели, и на фото. */
export function RetroBackgroundTile({ className, label, onSelect, selected, style }: RetroBackgroundTileProps) {
  return (
    <button
      aria-checked={selected}
      aria-label={label}
      className={`${TILE_CLASS} ${className} ${
        selected ? 'border-blue-600 dark:border-blue-400' : 'border-black/10 dark:border-white/15'
      }`}
      role="radio"
      style={style}
      title={label}
      type="button"
      onClick={onSelect}
    >
      {selected ? (
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white">
          <Icon className="h-3.5 w-3.5" name="check" />
        </span>
      ) : null}
    </button>
  );
}
