import type { Account, AccountInput } from '@adtags/shared';
import { SqliteError } from 'better-sqlite3';

import type { Db } from '../db/database.js';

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

const toAccount = (row: AccountRow): Account => ({
  id: row.id,
  name: row.name,
  description: row.description,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function normalizeName(name: string) {
  return name.normalize('NFC').toLocaleLowerCase('pt-BR');
}

export function createAccountsRepository(db: Db) {
  const selectAll = db.prepare<[], AccountRow>('SELECT * FROM accounts ORDER BY id');
  const selectById = db.prepare<[number], AccountRow>('SELECT * FROM accounts WHERE id = ?');
  const selectNames = db.prepare<[], Pick<AccountRow, 'id' | 'name'>>(
    'SELECT id, name FROM accounts',
  );
  const insert = db.prepare<[string, string, string, string]>(
    'INSERT INTO accounts (name, description, created_at, updated_at) VALUES (?, ?, ?, ?)',
  );
  const updateById = db.prepare<[string, string, string, number]>(
    'UPDATE accounts SET name = ?, description = ?, updated_at = ? WHERE id = ?',
  );
  const deleteById = db.prepare<[number]>('DELETE FROM accounts WHERE id = ?');

  function assertNameAvailable(name: string, ignoreId?: number) {
    const wanted = normalizeName(name);
    const taken = selectNames
      .all()
      .some((account) => account.id !== ignoreId && normalizeName(account.name) === wanted);
    if (taken) throw new NameTakenError();
  }

  function translateConstraint(error: unknown): never {
    if (error instanceof SqliteError && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw new NameTakenError();
    }
    throw error;
  }

  return {
    list(): Account[] {
      return selectAll.all().map(toAccount);
    },

    create(input: AccountInput): Account {
      assertNameAvailable(input.name);
      const now = new Date().toISOString();
      try {
        const { lastInsertRowid } = insert.run(input.name, input.description, now, now);
        return toAccount(selectById.get(Number(lastInsertRowid))!);
      } catch (error) {
        translateConstraint(error);
      }
    },

    update(id: number, input: AccountInput): Account | undefined {
      if (!selectById.get(id)) return undefined;
      assertNameAvailable(input.name, id);
      try {
        updateById.run(input.name, input.description, new Date().toISOString(), id);
      } catch (error) {
        translateConstraint(error);
      }
      return toAccount(selectById.get(id)!);
    },

    remove(id: number): boolean {
      return deleteById.run(id).changes > 0;
    },
  };
}

export type AccountsRepository = ReturnType<typeof createAccountsRepository>;
