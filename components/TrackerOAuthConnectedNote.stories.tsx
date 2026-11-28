import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TrackerOAuthConnectedNote } from './TrackerOAuthConnectedNote';

const meta = {
  title: 'Components/TrackerOAuthConnectedNote',
  component: TrackerOAuthConnectedNote,
  tags: ['autodocs'],
  args: { label: 'Yandex ID connected', provider: 'tracker' },
  decorators: [(Story) => <div className="max-w-sm"><Story /></div>],
} satisfies Meta<typeof TrackerOAuthConnectedNote>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Аккаунт подключён: галочка справа. */
export const Connected: Story = {};

/** Jira Cloud: в подписи — сайт, к которому выдан доступ. */
export const Atlassian: Story = {
  args: { label: 'Atlassian connected: acme.atlassian.net', provider: 'jira-cloud' },
};

/** После возврата с OAuth идёт вход — индикатор вместо галочки. */
export const SigningIn: Story = { args: { busy: true, label: 'Yandex ID connected — signing in…' } };

/** Длинный адрес сайта переносится, значок не сжимается. */
export const LongLabel: Story = {
  args: {
    label: 'Atlassian connected: a-very-long-company-workspace-name-for-planning.atlassian.net',
    provider: 'jira-cloud',
  },
};
