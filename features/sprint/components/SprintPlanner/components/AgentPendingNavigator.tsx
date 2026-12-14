'use client';

import type { RefObject } from 'react';

import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';

const PENDING_SELECTOR = '[data-agent-pending-approval]';
const FOCUS_ATTR = 'data-agent-pending-focus';
/** Сколько ждать, пока раскрытый сайдбар смонтирует тулбары целей. */
const REVEAL_POLL_MS = 50;
const REVEAL_TIMEOUT_MS = 1500;

const ARROW_CLASS =
  'inline-flex h-6 w-5 cursor-pointer items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-500/[0.12] hover:text-gray-800 active:bg-gray-500/[0.18] dark:text-gray-400 dark:hover:bg-white/[0.08] dark:hover:text-gray-100';

/** Пункт для обхода: строка (человек) сверху вниз, внутри неё — левый край карточки. */
export interface PendingOrderKey {
  /** Номер строки свимлейна сверху; null — пункт вне доски (цели в сайдбаре), они в конце. */
  lane: number | null;
  left: number;
  top: number;
}

export function comparePendingOrder(a: PendingOrderKey, b: PendingOrderKey): number {
  if (a.lane == null || b.lane == null) {
    // Вне доски — в конце и в порядке разметки (сортировка устойчива).
    return (a.lane == null ? 1 : 0) - (b.lane == null ? 1 : 0);
  }
  return a.lane - b.lane || a.left - b.left || a.top - b.top;
}

/** Тулбары ✓/✗ в порядке обхода: по людям сверху вниз, в строке слева направо. */
function pendingNodes(): Element[] {
  const lanes = [...document.querySelectorAll('[data-swimlane]')];
  return [...document.querySelectorAll(PENDING_SELECTOR)]
    .map((node) => {
      const lane = node.closest('[data-swimlane]');
      const rect = (node.closest('[data-agent-pending-host]') ?? node).getBoundingClientRect();
      const key: PendingOrderKey = { lane: lane ? lanes.indexOf(lane) : null, left: rect.left, top: rect.top };
      return { key, node };
    })
    .sort((a, b) => comparePendingOrder(a.key, b.key))
    .map(({ node }) => node);
}

/** Выбрать пункт: прокрутить к нему и пометить его тулбар. Метка держится до следующего выбора. */
function selectNode(
  selectedRef: RefObject<Element | null>,
  node: Element,
  onSelect: ((node: Element | null) => void) | undefined
): void {
  // Прокручиваем к карточке, а не к тулбару под ней: в центре экрана — сама правка.
  (node.closest('[data-agent-pending-host]') ?? node).scrollIntoView({
    behavior: 'smooth',
    block: 'center',
    inline: 'center',
  });
  selectedRef.current?.removeAttribute(FOCUS_ATTR);
  node.setAttribute(FOCUS_ATTR, '');
  selectedRef.current = node;
  onSelect?.(node);
}

/**
 * «‹ 2 / 5 ›» как у Cursor при правках файлов: сколько правок агента ждёт решения
 * и переход между ними. Пункты ищутся по тулбару ✓/✗ в DOM — свимлейн и сайдбар целей.
 * Цели при закрытом сайдбаре (или другой вкладке) не смонтированы: они идут в конце счёта,
 * и переход к ним зовёт `onRevealHidden` и ждёт, пока тулбар появится.
 * Выбранный пункт остаётся выбранным: на доске спринта только у него (и у правки под курсором)
 * виден тулбар. Решили его — выбор переходит к пункту, который встал на его место.
 */
export function AgentPendingNavigator({
  total,
  onRevealHidden,
  onSelect,
}: {
  total: number;
  onRevealHidden?: () => void;
  /** Выбран пункт (тулбар ✓/✗) или выбор снят (null): доска спринта ставит его правку в фокус. */
  onSelect?: (node: Element | null) => void;
}) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const selectedRef = useRef<Element | null>(null);
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(
    () => () => {
      if (revealTimerRef.current != null) {
        clearTimeout(revealTimerRef.current);
      }
      selectedRef.current?.removeAttribute(FOCUS_ATTR);
      onSelectRef.current?.(null);
    },
    []
  );

  // Счёт изменился — пункт решили. Кадр спустя доска уже без него: выбранный ушёл — выбор берёт
  // пункт на его месте; решили другой — номер выбранного пересчитывается по DOM.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const selected = selectedRef.current;
      if (!selected) {
        return;
      }
      const nodes = pendingNodes();
      if (selected.isConnected) {
        const at = nodes.indexOf(selected);
        setIndex(at >= 0 ? at : index);
        return;
      }
      selectedRef.current = null;
      const target = Math.min(index, total - 1);
      const node = nodes[target];
      if (node) {
        setIndex(target);
        selectNode(selectedRef, node, onSelectRef.current);
        return;
      }
      onSelectRef.current?.(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [index, total]);

  if (total <= 0) {
    return null;
  }
  const current = Math.min(index, total - 1);

  const focusNode = (node: Element) => selectNode(selectedRef, node, onSelect);

  const revealAndFocus = (target: number) => {
    onRevealHidden?.();
    if (revealTimerRef.current != null) {
      clearTimeout(revealTimerRef.current);
    }
    const deadline = Date.now() + REVEAL_TIMEOUT_MS;
    const poll = () => {
      const nodes = pendingNodes();
      const node = nodes[target];
      if (node) {
        revealTimerRef.current = null;
        focusNode(node);
        return;
      }
      if (Date.now() >= deadline) {
        revealTimerRef.current = null;
        const fallback = nodes.at(-1);
        if (fallback) {
          focusNode(fallback);
        }
        return;
      }
      revealTimerRef.current = setTimeout(poll, REVEAL_POLL_MS);
    };
    poll();
  };

  const go = (step: number) => {
    // Первое нажатие «›» ведёт к первой правке, «‹» — к последней. Выбранного пункта уже нет
    // (решили, а следующий не смонтирован) — «›» ведёт к тому, что встал на его место.
    const nothingSelected = !started || (step > 0 && selectedRef.current?.isConnected !== true);
    const base = nothingSelected ? current - Math.max(step, 0) : current;
    const next = (base + step + total) % total;
    setIndex(next);
    setStarted(true);
    const node = pendingNodes()[next];
    if (node) {
      focusNode(node);
      return;
    }
    revealAndFocus(next);
  };

  return (
    <span
      aria-label={t('agentSession.pendingCounterAria')}
      className="inline-flex h-6 items-center text-xs font-medium tabular-nums text-gray-700 dark:text-gray-200"
      data-agent-pending-navigator=""
      role="group"
    >
      <button aria-label={t('agentSession.pendingPrev')} className={ARROW_CLASS} type="button" onClick={() => go(-1)}>
        <Icon className="h-3.5 w-3.5" name="chevron-left" />
      </button>
      <span className="min-w-[2.5rem] text-center">
        {current + 1} / {total}
      </span>
      <button aria-label={t('agentSession.pendingNext')} className={ARROW_CLASS} type="button" onClick={() => go(1)}>
        <Icon className="h-3.5 w-3.5" name="chevron-right" />
      </button>
    </span>
  );
}
