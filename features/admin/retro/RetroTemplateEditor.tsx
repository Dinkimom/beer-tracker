'use client';

import type { RetroColumn } from '@/lib/retro/retroBoardShared';
import type { FormEvent } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useI18n } from '@/contexts/LanguageContext';
import { adminFormWidth, adminListBox, adminListShell } from '@/features/admin/adminUiTokens';
import { RetroTemplateColumnRow } from '@/features/admin/retro/RetroTemplateColumnRow';
import { readApiErrorMessage } from '@/lib/api/readApiError';
import { saveAdminRetroColumnTemplate } from '@/lib/api/retroColumnTemplate';
import {
  addRetroTemplateColumn,
  moveRetroTemplateColumn,
  removeRetroTemplateColumn,
  renameRetroTemplateColumn,
} from '@/lib/retro/retroColumnTemplate';

interface RetroTemplateEditorProps {
  initialColumns: RetroColumn[];
  organizationId: string;
}

function columnCanMoveDown(columns: readonly RetroColumn[], index: number): boolean {
  return index > 0 && index < columns.length - 1;
}

function columnCanMoveUp(index: number): boolean {
  return index > 1;
}

export function RetroTemplateEditor({ initialColumns, organizationId }: RetroTemplateEditorProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [columns, setColumns] = useState(initialColumns);
  const [draftTitle, setDraftTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const queryKey = ['retro-column-template', organizationId] as const;

  function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    saveAdminRetroColumnTemplate(organizationId, columns)
      .then((saved) => {
        toast.success(t('admin.retroTemplate.saved'));
        queryClient.setQueryData(queryKey, saved);
      })
      .catch((error: unknown) => {
        toast.error(readApiErrorMessage(error, t('admin.retroTemplate.saveError')));
      })
      .finally(() => setSaving(false));
  }

  function addColumn() {
    setColumns((current) => addRetroTemplateColumn(current, draftTitle));
    setDraftTitle('');
  }

  return (
    <form className={`${adminFormWidth} space-y-4 pt-5`} onSubmit={save}>
      <div className={`${adminListBox} !mt-0`}>
        <ul className={adminListShell}>
          {columns.map((column, index) => (
            <RetroTemplateColumnRow
              key={column.id}
              canDelete={column.role !== 'agreements'}
              canMoveDown={columnCanMoveDown(columns, index)}
              canMoveUp={columnCanMoveUp(index)}
              column={column}
              onDelete={() => setColumns((current) => removeRetroTemplateColumn(current, column.id))}
              onMove={(direction) =>
                setColumns((current) => moveRetroTemplateColumn(current, column.id, direction))
              }
              onRename={(title) => setColumns((current) => renameRetroTemplateColumn(current, column.id, title))}
            />
          ))}
        </ul>
        <div className="flex items-center gap-2 border-t border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-white/[0.03]">
          <Input
            aria-label={t('admin.retroTemplate.addColumn')}
            className="min-w-0 flex-1"
            placeholder={t('admin.retroTemplate.columnName')}
            size="sm"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
          />
          <Button
            className="h-8 shrink-0 whitespace-nowrap"
            disabled={!draftTitle.trim()}
            size="sm"
            type="button"
            variant="outline"
            onClick={addColumn}
          >
            {t('admin.retroTemplate.addColumn')}
          </Button>
        </div>
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400">{t('admin.retroTemplate.agreementsHint')}</p>
      <Button className="h-8" disabled={saving} size="sm" type="submit">
        {saving ? t('admin.retroTemplate.saving') : t('admin.retroTemplate.save')}
      </Button>
    </form>
  );
}
