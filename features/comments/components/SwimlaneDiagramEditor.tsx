'use client';

import type { ExcalidrawCommentScene } from '@/lib/comments/excalidrawCommentPayload';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { isDiagramEditorDirty } from '@/lib/comments/diagramEditorDirty';
import {
  EXCALIDRAW_SCENE_MAX_BYTES,
  serializeExcalidrawScene,
} from '@/lib/comments/excalidrawCommentPayload';

const SwimlaneDiagramCanvas = dynamic(
  () => import('./SwimlaneDiagramCanvas').then((mod) => mod.SwimlaneDiagramCanvas),
  { ssr: false }
);

interface SwimlaneDiagramEditorProps {
  initialScene: ExcalidrawCommentScene;
  onClose: () => void;
  /** Записать сцену; `false` — не получилось (окно повторит позже). */
  onSave: (scene: ExcalidrawCommentScene) => Promise<boolean>;
}

type DiagramSaveState = 'failed' | 'saved' | 'saving' | 'tooLarge';

/** Пауза в рисовании, после которой схема сохраняется сама. */
const AUTOSAVE_DELAY_MS = 800;
const AUTOSAVE_RETRY_DELAY_MS = 3000;

const SAVE_STATE_LABEL_KEYS = {
  failed: 'sprintPlanner.swimlane.quickAddMenu.diagramEditorSaveFailed',
  saved: 'sprintPlanner.swimlane.quickAddMenu.diagramEditorSaved',
  saving: 'sprintPlanner.swimlane.quickAddMenu.diagramEditorSaving',
  tooLarge: 'sprintPlanner.swimlane.quickAddMenu.diagramTooLarge',
} as const;

function isSceneTooLarge(scene: ExcalidrawCommentScene): boolean {
  return new TextEncoder().encode(serializeExcalidrawScene(scene)).length > EXCALIDRAW_SCENE_MAX_BYTES;
}

export function SwimlaneDiagramEditor({
  initialScene,
  onClose,
  onSave,
}: SwimlaneDiagramEditorProps) {
  const { t } = useI18n();
  const getSceneRef = useRef<(() => ExcalidrawCommentScene) | null>(null);
  const [nameDraft, setNameDraft] = useState(initialScene.name?.trim() ?? '');
  const [savedName, setSavedName] = useState(initialScene.name?.trim() ?? '');
  const [canvasRevision, setCanvasRevision] = useState<string | null>(null);
  const [savedCanvasRevision, setSavedCanvasRevision] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<DiagramSaveState>('saved');
  /** Правка, которую уже отказались сохранять из-за размера: не повторять, пока она та же. */
  const [rejectedKey, setRejectedKey] = useState<string | null>(null);
  const latestCanvasRevisionRef = useRef<string | null>(null);
  const canvasBaselineReadyRef = useRef(false);
  const [baselineReady, setBaselineReady] = useState(false);
  const namePlaceholder = t('sprintPlanner.swimlane.quickAddMenu.diagramNamePlaceholder');
  const dirty = isDiagramEditorDirty({
    canvasRevision,
    initialName: savedName,
    nameDraft,
    savedCanvasRevision,
  });
  const changeKey = `${canvasRevision ?? ''}\n${nameDraft.trim()}`;

  const readScene = useCallback(
    (): ExcalidrawCommentScene => ({ ...(getSceneRef.current?.() ?? initialScene), name: nameDraft }),
    [initialScene, nameDraft]
  );

  const saveNow = useCallback(async () => {
    const scene = readScene();
    if (isSceneTooLarge(scene)) {
      setRejectedKey(changeKey);
      setSaveState('tooLarge');
      return;
    }
    setSaveState('saving');
    const ok = await onSave(scene);
    if (!ok) {
      setSaveState('failed');
      return;
    }
    setSavedCanvasRevision(canvasRevision);
    setSavedName(nameDraft.trim());
    setSaveState('saved');
  }, [canvasRevision, changeKey, nameDraft, onSave, readScene]);

  useEffect(() => {
    if (!dirty || saveState === 'saving' || rejectedKey === changeKey) {
      return;
    }
    const delay = saveState === 'failed' ? AUTOSAVE_RETRY_DELAY_MS : AUTOSAVE_DELAY_MS;
    const timeoutId = window.setTimeout(() => void saveNow(), delay);
    return () => window.clearTimeout(timeoutId);
  }, [changeKey, dirty, rejectedKey, saveNow, saveState]);

  /** Закрытие не ждёт сети: несохранённый хвост уходит вдогонку, ошибка — тостом. */
  const handleClose = useCallback(() => {
    if (dirty) {
      const scene = readScene();
      if (isSceneTooLarge(scene)) {
        toast.error(t('sprintPlanner.swimlane.quickAddMenu.diagramTooLarge'));
      } else {
        onSave(scene).then((ok) => {
          if (!ok) {
            toast.error(t('sprintPlanner.swimlane.quickAddMenu.createDiagramFailed'));
          }
        });
      }
    }
    onClose();
  }, [dirty, onClose, onSave, readScene, t]);

  useEscapeKey(handleClose);

  const handleApiReady = useCallback((read: () => ExcalidrawCommentScene) => {
    getSceneRef.current = read;
  }, []);

  const handleContentRevision = useCallback((revision: string) => {
    latestCanvasRevisionRef.current = revision;
    if (!canvasBaselineReadyRef.current) {
      return;
    }
    setSavedCanvasRevision((saved) => saved ?? revision);
    setCanvasRevision((current) => (current === revision ? current : revision));
  }, []);

  useEffect(() => {
    // Excalidraw шлёт onChange на загрузке и подгонке камеры. База — сцена после этого.
    const timeoutId = window.setTimeout(() => {
      canvasBaselineReadyRef.current = true;
      setBaselineReady(true);
      const revision = latestCanvasRevisionRef.current;
      if (revision == null) {
        return;
      }
      setSavedCanvasRevision(revision);
      setCanvasRevision(revision);
    }, 300);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const pending = dirty && saveState === 'saved';
  const statusKey = pending ? SAVE_STATE_LABEL_KEYS.saving : SAVE_STATE_LABEL_KEYS[saveState];
  let saveStateAttr: string = saveState;
  if (!baselineReady) {
    saveStateAttr = 'loading';
  } else if (pending) {
    saveStateAttr = 'pending';
  }

  return createPortal(
    <div
      aria-label={t('sprintPlanner.swimlane.quickAddMenu.diagramEditorTitle')}
      className="fixed inset-0 flex flex-col bg-black/70 p-4"
      role="dialog"
      style={{ zIndex: ZIndex.modalBackdrop }}
      onClick={handleClose}
    >
      <div
        className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg bg-white dark:bg-gray-900"
        style={{ zIndex: ZIndex.modal }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-4 py-2 dark:border-gray-700">
          <input
            aria-label={namePlaceholder}
            className="min-w-0 flex-1 bg-transparent font-sans text-sm font-medium text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500"
            placeholder={namePlaceholder}
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          <div className="flex items-center gap-3">
            <span
              className={`whitespace-nowrap font-sans text-xs ${
                saveState === 'failed' || saveState === 'tooLarge' ? 'text-red-600 dark:text-red-400' : 'text-ds-text-muted'
              }`}
              data-diagram-save-state={saveStateAttr}
              role="status"
            >
              {baselineReady ? t(statusKey) : null}
            </span>
            <Button
              aria-label={t('sprintPlanner.swimlane.quickAddMenu.diagramEditorClose')}
              className="!h-8 !w-8 !min-h-0 !min-w-0 !rounded-lg !p-0"
              type="button"
              variant="secondary"
              onClick={handleClose}
            >
              <Icon className="h-4 w-4" name="close" size="sm" />
            </Button>
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          <SwimlaneDiagramCanvas
            initialScene={initialScene}
            onApiReady={handleApiReady}
            onContentRevision={handleContentRevision}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
