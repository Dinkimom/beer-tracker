'use client';

import type { GoalItemEditing } from './GoalItem';

import { Button } from '@/components/Button';
import { useI18n } from '@/contexts/LanguageContext';
import { glassLensControlClass } from '@/features/context-menu/contextMenuClasses';

/** Поле правки текста цели: Enter сохраняет, Shift+Enter — новая строка, Escape отменяет. */
export function GoalItemEditingPanel({ editing }: { editing: GoalItemEditing }) {
  const { t } = useI18n();
  const { onCancel, onSave } = editing;

  return (
    <div className="flex-1 flex flex-col gap-3 min-w-0 px-3 pt-1 pb-1">
      <textarea
        autoFocus
        className={`w-full min-h-[4.5rem] resize-y rounded-lg px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder:text-gray-500 ${glassLensControlClass()}`}
        placeholder={t('sidebar.goalItem.placeholder')}
        rows={3}
        value={editing.text}
        onChange={(e) => editing.onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSave();
          } else if (e.key === 'Escape') {
            onCancel();
          }
        }}
      />
      <div className="flex justify-end gap-1.5">
        <Button className="px-2 py-1 text-xs" title={t('sidebar.goalItem.cancelTitle')} type="button" variant="secondary" onClick={onCancel}>
          {t('sidebar.goalItem.cancel')}
        </Button>
        <Button className="px-2 py-1 text-xs" title={t('sidebar.goalItem.saveTitle')} type="button" variant="primary" onClick={onSave}>
          {t('sidebar.goalItem.save')}
        </Button>
      </div>
    </div>
  );
}
