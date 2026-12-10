import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, relative } from 'node:path';

import Database from 'better-sqlite3';

import { API_ROOT, IN_MEMORY_DATABASE } from '../env.js';
import { migrations } from './migrations.js';
import { seed } from './seed.js';

export type Db = Database.Database;

export class DatabaseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'DatabaseError';
  }
}

export function describeLocation(path: string) {
  if (path === IN_MEMORY_DATABASE) return 'em memória';
  const fromApi = relative(API_ROOT, path);
  if (fromApi.startsWith('..') || isAbsolute(fromApi)) return path;
  return `apps/api/${fromApi.replaceAll('\\', '/')}`;
}

export function openDatabase(path: string): { db: Db; created: boolean } {
  let db: Db;
  try {
    if (path !== IN_MEMORY_DATABASE) mkdirSync(dirname(path), { recursive: true });
    db = new Database(path);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  } catch (error) {
    throw new DatabaseError(
      `Não foi possível abrir o banco em ${path}: ${(error as Error).message}`,
      { cause: error },
    );
  }

  try {
    return { db, created: migrate(db) };
  } catch (error) {
    db.close();
    throw error;
  }
}

function migrate(db: Db): boolean {
  const current = db.pragma('user_version', { simple: true }) as number;
  if (current > migrations.length) {
    throw new DatabaseError(
      `O banco está na versão ${current}, mais nova que a desta API (${migrations.length}). Rode "npm run db:reset" para recriá-lo.`,
    );
  }

  db.transaction(() => {
    for (const migration of migrations.slice(current)) {
      if (typeof migration === 'string') db.exec(migration);
      else migration(db);
    }
    if (current === 0) seed(db);
    db.pragma(`user_version = ${migrations.length}`);
  })();

  return current === 0;
}

export function resetDatabase(db: Db) {
  const tables = db
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .pluck()
    .all() as string[];

  db.transaction(() => {
    for (const table of tables) db.exec(`DROP TABLE "${table}"`);
    db.pragma('user_version = 0');
  })();

  migrate(db);
}
