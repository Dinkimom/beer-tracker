'use client';

/**
 * Название статуса как в трекере. Ключ показываем второй строкой, только когда он отличается от названия:
 * тип статуса уже назван заголовком группы.
 */
export function TrackerStatusTitleCell({
  display,
  mutedClass,
  statusKey,
}: {
  display: string;
  mutedClass: string;
  statusKey: string;
}) {
  const title = display.trim() || statusKey;
  const same = title.toLowerCase() === statusKey.trim().toLowerCase();

  return (
    <div>
      <div className="font-medium text-gray-900 dark:text-gray-100">{title}</div>
      {same ? null : (
        <div className={`mt-0.5 text-xs ${mutedClass}`}>
          <code className="rounded bg-gray-100 px-0.5 dark:bg-gray-800">{statusKey}</code>
        </div>
      )}
    </div>
  );
}
