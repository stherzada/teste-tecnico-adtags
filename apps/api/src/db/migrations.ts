import type { Db } from './database.js';
import { nameKey } from './name-key.js';

export type Migration = string | ((db: Db) => void);

export const migrations: readonly Migration[] = [
  `CREATE TABLE accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (length(name) BETWEEN 1 AND 50),
    description TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 40),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,

  (db) => {
    const lastId = db
      .prepare("SELECT seq FROM sqlite_sequence WHERE name = 'accounts'")
      .pluck()
      .get() as number | undefined;

    db.exec(`CREATE TABLE accounts_v2 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 50),
      name_key TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 40),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`);

    const rows = db
      .prepare('SELECT id, name, description, created_at, updated_at FROM accounts ORDER BY id')
      .all() as {
      id: number;
      name: string;
      description: string;
      created_at: string;
      updated_at: string;
    }[];
    const insert = db.prepare(
      'INSERT INTO accounts_v2 (id, name, name_key, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const row of rows) {
      insert.run(
        row.id,
        row.name,
        nameKey(row.name),
        row.description,
        row.created_at,
        row.updated_at,
      );
    }

    db.exec('DROP TABLE accounts');
    db.exec('ALTER TABLE accounts_v2 RENAME TO accounts');
    if (lastId !== undefined) {
      db.prepare("UPDATE sqlite_sequence SET seq = max(seq, ?) WHERE name = 'accounts'").run(
        lastId,
      );
      db.prepare(
        "INSERT INTO sqlite_sequence (name, seq) SELECT 'accounts', ? WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'accounts')",
      ).run(lastId);
    }
  },
];
