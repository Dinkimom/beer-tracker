/** @vitest-environment jsdom */

import type { ChecklistItem } from '@/types/tracker';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GoalItem } from './GoalItem';

vi.mock('@/contexts/LanguageContext', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
vi.mock('@/components/TextTooltip', () => ({
  wrapWithTextTooltip: (node: React.ReactNode) => node,
}));

const goal = (over: Partial<ChecklistItem> = {}): ChecklistItem => ({
  checked: false,
  checklistItemType: 'standard',
  id: 'g1',
  text: 'Ship checkout',
  ...over,
});

afterEach(cleanup);

describe('GoalItem', () => {
  it('без действий цель только отмечается: флажок и текст с номером, кнопок нет', () => {
    const onCheckboxChange = vi.fn();
    render(<GoalItem index={2} isUpdating={false} item={goal()} onCheckboxChange={onCheckboxChange} />);

    expect(screen.getByText('2. Ship checkout')).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onCheckboxChange).toHaveBeenCalledWith(true);
  });

  it('с действиями показывает «править» и «удалить», клик по тексту начинает правку', () => {
    const actions = { canEdit: true, onDelete: vi.fn(), onStartEdit: vi.fn() };
    render(<GoalItem actions={actions} isUpdating={false} item={goal()} onCheckboxChange={vi.fn()} />);

    fireEvent.click(screen.getByText('Ship checkout'));
    fireEvent.click(screen.getByRole('button', { name: 'sidebar.goalItem.editAria' }));
    expect(actions.onStartEdit).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'sidebar.goalItem.deleteAria' }));
    expect(actions.onDelete).toHaveBeenCalledTimes(1);
  });

  it('неактивная строка (нельзя править или идёт сохранение) не даёт править и блокирует флажок', () => {
    const actions = { canEdit: true, onDelete: vi.fn(), onStartEdit: vi.fn() };
    const { rerender } = render(<GoalItem actions={actions} isUpdating item={goal()} onCheckboxChange={vi.fn()} />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect((screen.getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);

    rerender(
      <GoalItem actions={{ ...actions, canEdit: false }} isUpdating={false} item={goal()} onCheckboxChange={vi.fn()} />
    );
    fireEvent.click(screen.getByText('Ship checkout'));
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(actions.onStartEdit).not.toHaveBeenCalled();
  });

  it('в режиме правки вместо флажка и текста — поле: Enter сохраняет, Escape отменяет', () => {
    const editing = { text: 'Ship checkout v2', onCancel: vi.fn(), onChange: vi.fn(), onSave: vi.fn() };
    render(<GoalItem editing={editing} isUpdating={false} item={goal()} onCheckboxChange={vi.fn()} />);

    expect(screen.queryByRole('checkbox')).toBeNull();
    const field = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(field.value).toBe('Ship checkout v2');
    fireEvent.change(field, { target: { value: 'next' } });
    expect(editing.onChange).toHaveBeenCalledWith('next');
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
    expect(editing.onSave).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(editing.onSave).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(editing.onCancel).toHaveBeenCalledTimes(1);
  });

  it('у новой цели флажка нет, пока она не сохранена', () => {
    render(<GoalItem isUpdating={false} item={goal({ id: 'new-1', text: '' })} onCheckboxChange={vi.fn()} />);

    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});
