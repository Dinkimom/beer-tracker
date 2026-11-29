'use client';

import { BeerMugIcon } from '@/components/BeerMugIcon';
import { TextTooltip } from '@/components/TextTooltip';
import { BEER_SCORE_MAX_GLASSES } from '@/lib/sprintMetrics/beerScore';

const SIZE_CLASS = {
  bar: {
    gap: 'gap-1',
    icon: 'sm',
    shell: 'h-8 shrink-0 rounded-lg px-2.5',
  },
  lg: {
    gap: 'gap-1',
    icon: 'lg',
    shell: 'rounded-xl px-2.5 py-2',
  },
} as const;

/** Насколько налита кружка `index` (0–1) при скоре `glasses` из пяти. */
export function sprintScoreMugFill(glasses: number, index: number): number {
  if (!Number.isFinite(glasses)) {
    return 0;
  }
  return Math.max(0, Math.min(1, glasses - index));
}

/** Скор для подписи: «3,6» в русском и казахском, «3.6» в английском. */
export function formatSprintScoreGlasses(glasses: number, language: string): string {
  const clamped = Math.max(0, Math.min(BEER_SCORE_MAX_GLASSES, Number.isFinite(glasses) ? glasses : 0));
  const text = String(Math.round(clamped * 10) / 10);
  return language === 'en' ? text : text.replace('.', ',');
}

const STATIC_SHELL =
  'inline-flex items-center bg-gray-100 dark:bg-gray-700/70';
/** Кнопка в шапке планера: полупрозрачная заливка без кромки — это не поле ввода. */
const BUTTON_SHELL =
  'inline-flex items-center cursor-pointer border-0 bg-black/[0.05] transition-all duration-200 hover:bg-black/10 active:scale-[0.98] active:bg-black/[0.16] dark:bg-black/25 dark:hover:bg-black/40 dark:active:bg-black/50';

export function SprintScoreMarkInline({
  ariaLabel,
  forecast = false,
  glasses,
  size,
  onClick,
}: {
  ariaLabel: string;
  /** Спринт идёт: перед кружками «≈» — это прогноз, а не итог. */
  forecast?: boolean;
  glasses: number;
  size: keyof typeof SIZE_CLASS;
  onClick?: () => void;
}) {
  const styles = SIZE_CLASS[size];
  const className = `${onClick ? BUTTON_SHELL : STATIC_SHELL} ${styles.gap} ${styles.shell}`;
  const icons = Array.from({ length: BEER_SCORE_MAX_GLASSES }, (_, index) => {
    const fill = sprintScoreMugFill(glasses, index);
    if (fill <= 0 || fill >= 1) {
      return <BeerMugIcon key={index} size={styles.icon} tone={fill >= 1 ? 'color' : 'solid'} />;
    }
    // Неполная кружка: цветная поверх серой, обрезанная снизу вверх по доле налива.
    return (
      <span key={index} className="relative inline-flex shrink-0" data-mug-fill={Math.round(fill * 100)}>
        <BeerMugIcon size={styles.icon} tone="solid" />
        <span className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: `${fill * 100}%` }}>
          <BeerMugIcon className="absolute bottom-0 left-0 max-w-none" size={styles.icon} tone="color" />
        </span>
      </span>
    );
  });
  const content = (
    <>
      {forecast ? (
        <span aria-hidden className="text-sm font-semibold text-gray-500 dark:text-gray-400">
          ≈
        </span>
      ) : null}
      {icons}
    </>
  );

  return (
    <TextTooltip content={ariaLabel}>
      {onClick ? (
        <button
          aria-label={ariaLabel}
          className={className}
          type="button"
          onClick={onClick}
        >
          {content}
        </button>
      ) : (
        <span aria-label={ariaLabel} className={className} role="img">
          {content}
        </span>
      )}
    </TextTooltip>
  );
}
