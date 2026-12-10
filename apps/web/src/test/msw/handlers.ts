import type { Account } from '@adtags/shared';
import { http, HttpResponse } from 'msw';

export function makeAccount(
  id: number,
  name: string,
  description = 'Descrição da conta.',
): Account {
  const timestamp = '2026-01-01T00:00:00.000Z';
  return { id, name, description, createdAt: timestamp, updatedAt: timestamp };
}

export const seedAccounts: Account[] = [
  makeAccount(1, 'Time UX'),
  makeAccount(2, 'AdOps'),
  makeAccount(3, 'TechOps'),
  makeAccount(4, 'Time Dev'),
];

export const FAKE_BANNER_SOURCE = `
window.bannerRuns = (window.bannerRuns || 0) + 1;
if (!window.bannerGptQa1) {
  const run = window.bannerRuns;
  window.bannerGptQa1 = {
    run,
    destroy() {
      window.destroyedRuns = (window.destroyedRuns || []).concat(run);
      delete window.bannerGptQa1;
    },
  };
}
`;

export const handlers = [
  http.get('/api/accounts', () => HttpResponse.json(seedAccounts)),
  http.get('/banner-demo/banner-gpt.js', () =>
    HttpResponse.text(FAKE_BANNER_SOURCE, { headers: { 'Content-Type': 'text/javascript' } }),
  ),
];
