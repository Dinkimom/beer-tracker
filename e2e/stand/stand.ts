/**
 * Общие данные стенда регресса (`pnpm e2e:stand`, scripts/e2e/stand.sh): учётки, команды, адрес otorva,
 * снимки данных и файлы состояния между спеками. Интерфейс стенда — на русском (основной язык
 * продукта); тексты в спеках — по ключам словаря `ui`, а не литералами.
 */
import type { StandOtorvaSeed } from './seedOtorva';
import type { BrowserContext } from '@playwright/test';

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

import { ruMessages } from '@/lib/i18n/messages/ru';

export const ui = ruMessages;

export const STAND_ADMIN = {
  email: 'ada@stand.local',
  firstName: 'Ада',
  lastName: 'Лавлейс',
  organization: 'Стенд регресса',
  // Учётка одноразового стенда, не секрет.
  secret: 'stand-password-123',
} as const;

/** Тимлид второй команды: в админке видит только её. Пароль — как у людей фикстуры (`STAND_PEOPLE_SECRET`). */
export const STAND_LEAD = { email: 'grace@stand.local', firstName: 'Грейс', lastName: 'Хоппер' } as const;

/** Пароль людей стенда в otorva (кроме первого админа): стенд одноразовый. */
export const STAND_PEOPLE_SECRET = 'stand-people-123';

/** Команда планера на доске otorva из сида: люди и задачи фикстур демо. */
export const STAND_TEAM = 'Демо';

/** Вторая команда на своей доске: в ней только тимлид `STAND_LEAD`, задач нет. */
export const STAND_LEAD_TEAM = 'Платформа';

export const STAND_OTORVA_URL = process.env.E2E_STAND_OTORVA_URL ?? 'http://127.0.0.1:58090/api/v1';

const STAND_SEED_FILE = 'e2e/.results/stand/seed.json';

/**
 * Сессии после входа по email и паролю (`storageState` Playwright), их пишет сид (`seed.setup.ts`):
 * админ организации, тимлид команды «Платформа» и участник команды «Демо» без прав в админке.
 */
export const STAND_STATES = {
  admin: 'e2e/.results/stand/admin-state.json',
  lead: 'e2e/.results/stand/lead-state.json',
  member: 'e2e/.results/stand/member-state.json',
} as const;

/** Результат сида: трекер (ключи задач, доски, спринты, люди) и планер (организация, команды). */
interface StandSeed extends StandOtorvaSeed {
  /** Email участника без прав в админке (сессия `STAND_STATES.member`). */
  memberEmail: string;
  organizationId: string;
  teams: { demo: string; platform: string };
}

export function writeStandSeed(seed: StandSeed): void {
  fs.writeFileSync(STAND_SEED_FILE, JSON.stringify(seed, null, 2));
}

export function readStandSeed(): StandSeed {
  return JSON.parse(fs.readFileSync(STAND_SEED_FILE, 'utf8')) as StandSeed;
}

type StandSnapshot = 'empty' | 'seeded';

function standSh(command: 'restore' | 'snapshot', snapshot: StandSnapshot): void {
  execFileSync('/bin/bash', ['scripts/e2e/stand.sh', command, snapshot], { stdio: ['ignore', 'ignore', 'inherit'] });
}

/**
 * Вернуть данные стенда к снимку: `seeded` — после сида (по умолчанию), `empty` — до первого входа.
 * Спека зовёт это в `beforeAll`, поэтому может сохранять и не зависит от того, что шло до неё.
 */
export function restoreStand(snapshot: StandSnapshot = 'seeded'): void {
  standSh('restore', snapshot);
}

export function snapshotStand(snapshot: StandSnapshot): void {
  standSh('snapshot', snapshot);
}

/**
 * Сессия контекста (cookie + токен трекера в localStorage) без кэша React Query
 * (`components/QueryProvider.tsx`): в нём списки на момент входа, они «свежие» 30 минут, и планер
 * в новом контексте не перезапросил бы доски, созданные позже.
 */
export async function sessionState(context: BrowserContext) {
  const state = await context.storageState();
  for (const origin of state.origins) {
    origin.localStorage = origin.localStorage.filter((item) => item.name !== 'beer-tracker-query-cache');
  }
  return state;
}
