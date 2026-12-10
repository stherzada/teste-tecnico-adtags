import type { Account, AccountInput } from '@adtags/shared';
import { SqliteError } from 'better-sqlite3';

import type { Db } from '../db/database.js';
import { nameKey } from '../db/name-key.js';

interface AccountRow {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export class NameTakenError extends Error {
  constructor() {
    super('Já existe uma conta com esse nome.');
    this.name = 'NameTakenError';
  }
}

const COLUMNS = 'id, name, description, created_at, updated_at';

const toAccount = (row: AccountRow): Account => ({
  id: row.id,
  name: row.name,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

function withUniqueName<T>(write: () => T): T {
  try {
    return write();
  } catch (error) {
    if (error instanceof SqliteError && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new NameTakenError();
    }
    throw error;
  }
}

export function createAccountsRepository(db: Db) {
  const selectAll = db.prepare<[], AccountRow>(`SELECT ${COLUMNS} FROM accounts ORDER BY id`);
  const insert = db.prepare<[string, string, string, string, string], AccountRow>(
    `INSERT INTO accounts (name, name_key, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
  );
  const updateById = db.prepare<[string, string, string, string, number], AccountRow>(
    `UPDATE accounts SET name = ?, name_key = ?, description = ?, updated_at = ?
     WHERE id = ? RETURNING ${COLUMNS}`,
  );
  const deleteById = db.prepare<[number]>('DELETE FROM accounts WHERE id = ?');

  return {
    list(): Account[] {
      return selectAll.all().map(toAccount);
    },

    create({ name, description }: AccountInput): Account {
      const now = new Date().toISOString();
      const row = withUniqueName(() => insert.get(name, nameKey(name), description, now, now));
      return toAccount(row!);
    },

    update(id: number, { name, description }: AccountInput): Account | undefined {
      const now = new Date().toISOString();
      const row = withUniqueName(() => updateById.get(name, nameKey(name), description, now, id));
      return row && toAccount(row);
    },

    remove(id: number): boolean {
      return deleteById.run(id).changes > 0;
    },
  };
}

export type AccountsRepository = ReturnType<typeof createAccountsRepository>;
