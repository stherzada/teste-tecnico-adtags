import type { Db } from './database.js';
import { nameKey } from './name-key.js';

export const SEED_ACCOUNTS = [
  { name: 'Time UX', description: 'Descrição da conta.' },
  { name: 'AdOps', description: 'Descrição da conta.' },
  { name: 'TechOps', description: 'Descrição da conta.' },
  { name: 'Time Dev', description: 'Descrição da conta.' },
] as const;

export function seed(db: Db) {
  const insert = db.prepare('INSERT INTO accounts (name, name_key, description) VALUES (?, ?, ?)');
  for (const { name, description } of SEED_ACCOUNTS) insert.run(name, nameKey(name), description);
}
