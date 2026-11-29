'use client';

import type { IssueChangelogWithComments } from '@/types/tracker';

import { useState } from 'react';
import toast from 'react-hot-toast';

import { Button } from '@/components/Button';
import { TextArea } from '@/components/TextArea';
import { useI18n } from '@/contexts/LanguageContext';
import { addIssueComment } from '@/lib/api/issues';

interface TaskInfoSidebarCommentComposerProps {
  issueKey: string;
  /** Лента задачи уже с новым комментарием. */
  onPosted: (data: IssueChangelogWithComments) => void;
}

/** Поле комментария к задаче в трекере. Кнопки появляются с текстом; ⌘/Ctrl+Enter отправляет, Escape очищает. */
export function TaskInfoSidebarCommentComposer({ issueKey, onPosted }: TaskInfoSidebarCommentComposerProps) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const canSend = text.trim().length > 0 && !isSending;

  const send = async () => {
    if (!canSend) {
      return;
    }
    setIsSending(true);
    try {
      onPosted(await addIssueComment(issueKey, text.trim()));
      setText('');
    } catch {
      toast.error(t('sprintPlanner.taskInfo.commentFailed'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mt-2">
      <TextArea
        aria-label={t('sprintPlanner.taskInfo.commentPlaceholder')}
        disabled={isSending}
        placeholder={t('sprintPlanner.taskInfo.commentPlaceholder')}
        rows={text ? 3 : 1}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void send();
            return;
          }
          if (event.key === 'Escape' && text) {
            event.stopPropagation();
            setText('');
          }
        }}
      />
      {text ? (
        <div className="mt-2 flex items-center gap-2">
          <Button disabled={!canSend} size="sm" type="button" onClick={() => void send()}>
            {t('sprintPlanner.taskInfo.commentSend')}
          </Button>
          <Button disabled={isSending} size="sm" type="button" variant="ghost" onClick={() => setText('')}>
            {t('common.cancel')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
