'use client';

import type { DescriptionEditorMode } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarDescriptionToolbar';
import type { Task } from '@/types';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import {
  TaskInfoSidebarDescriptionEditor,
  type TaskInfoSidebarDescriptionEditorHandle,
} from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarDescriptionEditor';
import {
  normalizeEditorMarkdown,
  trackerDescriptionToEditorMarkdown,
} from '@/features/task/components/TaskInfoSidebar/trackerDescriptionParse';
import { getTaskTrackerDisplayKey } from '@/features/task/utils/taskUtils';
import { updateIssueFields } from '@/lib/beerTrackerApi';

const DESCRIPTION_VIEW_CLASS =
  '-mx-3 mt-1 w-[calc(100%+1.5rem)] rounded-lg border border-transparent px-0 py-0';

/** Та же поверхность, что у сайдбара (`dark:bg-gray-800`), чтобы редактор не выбивался островом. */
const DESCRIPTION_EDIT_CLASS =
  'mt-1 w-full overflow-hidden rounded-xl border border-ds-border-subtle bg-white focus-within:border-gray-300 dark:bg-gray-800 dark:focus-within:border-gray-600';

interface TaskInfoSidebarDescriptionFieldProps {
  isDescriptionLoading?: boolean;
  task: Task;
  onFieldsSaved?: (fields: { description?: string; name?: string }) => void;
}

export function TaskInfoSidebarDescriptionField({
  isDescriptionLoading = false,
  task,
  onFieldsSaved,
}: TaskInfoSidebarDescriptionFieldProps) {
  const { t } = useI18n();
  const editorRef = useRef<TaskInfoSidebarDescriptionEditorHandle>(null);
  const isSavingRef = useRef(false);
  const baselineMarkdownRef = useRef(trackerDescriptionToEditorMarkdown(task.description));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editorMode, setEditorMode] = useState<DescriptionEditorMode>('wysiwyg');

  const canEdit = !task.isLocalTask && !isSaving && !isDescriptionLoading;
  const contentMarkdown = trackerDescriptionToEditorMarkdown(task.description);

  const startEdit = () => {
    if (!canEdit) {
      return;
    }
    baselineMarkdownRef.current = contentMarkdown;
    setEditorMode('wysiwyg');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    editorRef.current?.setMarkdown(baselineMarkdownRef.current);
    setEditorMode('wysiwyg');
    setIsEditing(false);
  };

  const saveEdit = async () => {
    if (isSavingRef.current) {
      return;
    }

    const nextDescription = editorRef.current?.getMarkdown() ?? contentMarkdown;
    if (
      normalizeEditorMarkdown(nextDescription) ===
      normalizeEditorMarkdown(baselineMarkdownRef.current)
    ) {
      setEditorMode('wysiwyg');
      setIsEditing(false);
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    const ok = await updateIssueFields(getTaskTrackerDisplayKey(task), {
      description: nextDescription,
    });
    isSavingRef.current = false;
    setIsSaving(false);
    if (!ok) {
      toast.error(t('sprintPlanner.taskInfo.saveDescriptionFailed'));
      return;
    }

    baselineMarkdownRef.current = nextDescription;
    onFieldsSaved?.({ description: nextDescription });
    setEditorMode('wysiwyg');
    setIsEditing(false);
  };

  if (isDescriptionLoading) {
    return (
      <p className="mt-1 text-sm text-ds-text-muted">
        {t('sprintPlanner.taskInfo.descriptionLoading')}
      </p>
    );
  }

  if (!isEditing && !contentMarkdown.trim()) {
    return canEdit ? (
      <button
        className="-mx-2 mt-1 cursor-pointer rounded-md px-2 py-1.5 text-left text-sm text-ds-text-muted transition-colors hover:bg-gray-100 hover:text-gray-800 active:bg-gray-200 dark:hover:bg-gray-700 dark:hover:text-gray-100 dark:active:bg-gray-600"
        type="button"
        onClick={startEdit}
      >
        {t('sprintPlanner.taskInfo.addDescription')}
      </button>
    ) : (
      <p className="mt-1 py-1.5 text-sm text-ds-text-muted">{t('sprintPlanner.taskInfo.noDescription')}</p>
    );
  }

  return (
    <div className="group relative">
      {canEdit && !isEditing ? (
        <HeaderIconButton
          className="absolute right-0 top-1 z-10 opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
          title={t('sprintPlanner.taskInfo.editDescription')}
          onClick={(event) => {
            event.stopPropagation();
            startEdit();
          }}
        >
          <Icon className="h-4 w-4 shrink-0" name="edit" />
        </HeaderIconButton>
      ) : null}
      <div
        className={`${isEditing ? DESCRIPTION_EDIT_CLASS : DESCRIPTION_VIEW_CLASS} ${
          isSaving ? 'opacity-60' : ''
        }`}
      >
        <TaskInfoSidebarDescriptionEditor
          ref={editorRef}
          ariaLabel={t('sprintPlanner.taskInfo.editDescription')}
          contentMarkdown={contentMarkdown}
          editable={isEditing}
          mode={editorMode}
          saving={isSaving}
          onCancel={cancelEdit}
          onModeChange={setEditorMode}
          onSave={() => {
            void saveEdit();
          }}
        />
      </div>
    </div>
  );
}
