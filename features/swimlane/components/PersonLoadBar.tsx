/** Шкала «занято из велосити»: заполнение — доля занятого, красная — занято больше велосити. */
export function PersonLoadBar({ over, share }: { over: boolean; share: number }) {
  return (
    <span
      aria-hidden
      className="block h-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600"
      data-person-load-bar={over ? 'over' : 'ok'}
    >
      <span
        className={`block h-full rounded-full ${over ? 'bg-red-600 dark:bg-red-400' : 'bg-green-600 dark:bg-green-400'}`}
        style={{ width: `${Math.round(share * 100)}%` }}
      />
    </span>
  );
}
