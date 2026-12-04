import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from './Button';
import { TextTooltip } from './TextTooltip';

const LONG_TEXT = Array.from(
  { length: 12 },
  (_, i) => `Комментарий ${i + 1}: решение по задаче, которое хочется дочитать до конца, не держа курсор на триггере.`
);

const meta = {
  title: 'Components/TextTooltip',
  component: TextTooltip,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    children: <Button>Наведи</Button>,
    content: 'Подсказка у кнопки',
    delayDuration: 200,
  },
} satisfies Meta<typeof TextTooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Обычная подсказка: появляется при наведении, пропадает, когда курсор уходит. */
export const Default: Story = {};

/** Интерактивная: на неё можно перевести курсор и прокрутить. */
export const Interactive: Story = {
  args: {
    content: (
      <div className="max-h-40 max-w-xs space-y-1 overflow-y-auto">
        {LONG_TEXT.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    ),
    interactive: true,
  },
};

/**
 * Закрепление кликом: клик по кнопке оставляет подсказку на месте без мигания, внутри можно прокрутить
 * и выделить текст. Повторный клик по кнопке, клик мимо или Esc закрывают.
 */
export const PinOnClick: Story = {
  args: {
    children: <Button>Наведи и кликни</Button>,
    content: (
      <div className="max-h-40 max-w-xs space-y-1 overflow-y-auto">
        {LONG_TEXT.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    ),
    pinOnClick: true,
  },
};

/** Выключенная: триггер без подсказки. */
export const Disabled: Story = {
  args: { disabled: true },
};
