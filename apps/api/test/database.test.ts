import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';

import Database from 'better-sqlite3';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
  DatabaseError,
  describeLocation,
  openDatabase,
  resetDatabase,
} from '../src/db/database.js';
import { API_ROOT } from '../src/env.js';
import type { Db } from '../src/db/database.js';
import { migrations } from '../src/db/migrations.js';
import { nameKey } from '../src/db/name-key.js';
import { createAccountsRepository, NameTakenError } from '../src/accounts/repository.js';
import { SEED_ACCOUNTS } from '../src/db/seed.js';

const openDbs: Db[] = [];
const tempDirs: string[] = [];

function open(path = ':memory:') {
  const result = openDatabase(path);
  openDbs.push(result.db);
  return result;
}

function tempDbPath() {
  const dir = mkdtempSync(join(tmpdir(), 'adtags-db-'));
  tempDirs.push(dir);
  return join(dir, 'nested', 'accounts.db');
}

function names(db: Db) {
  return db.prepare('SELECT name FROM accounts ORDER BY id').pluck().all();
}

afterEach(() => {
  for (const db of openDbs.splice(0)) if (db.open) db.close();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('openDatabase', () => {
  it('cria o esquema e as contas de exemplo, na ordem da imagem do layout', () => {
    const { db, created } = open();

    expect(created).toBe(true);
    expect(names(db)).toEqual(['Time UX', 'AdOps', 'TechOps', 'Time Dev']);
    expect(db.pragma('user_version', { simple: true })).toBe(migrations.length);
  });

  it('preenche id e datas automaticamente', () => {
    const { db } = open();
    const account = db.prepare('SELECT * FROM accounts WHERE id = 1').get() as Record<
      string,
      unknown
    >;

    expect(account).toMatchObject({ id: 1, name: 'Time UX', description: 'Descrição da conta.' });
    expect(account.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(account.updated_at).toBe(account.created_at);
  });

  it('cria as pastas do caminho e reabre o banco sem duplicar o seed', () => {
    const path = tempDbPath();

    const first = open(path);
    expect(existsSync(path)).toBe(true);
    first.db.close();

    const second = open(path);
    expect(second.created).toBe(false);
    expect(names(second.db)).toHaveLength(SEED_ACCOUNTS.length);
  });

  it('não recria as contas de exemplo se o usuário excluir todas', () => {
    const path = tempDbPath();
    const first = open(path);
    first.db.exec('DELETE FROM accounts');
    first.db.close();

    expect(names(open(path).db)).toEqual([]);
  });

  it('recusa um banco de uma versão mais nova que a da API', () => {
    const path = tempDbPath();
    const first = open(path);
    first.db.pragma(`user_version = ${migrations.length + 1}`);
    first.db.close();

    expect(() => openDatabase(path)).toThrow(DatabaseError);
    expect(() => openDatabase(path)).toThrow(/npm run db:reset/);
  });

  it('explica quando não consegue abrir o arquivo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'adtags-db-'));
    tempDirs.push(dir);

    expect(() => openDatabase(dir)).toThrow(/Não foi possível abrir o banco em/);
  });
});

describe('regras da tabela accounts', () => {
  const insert = (db: Db, name: string, description = 'Descrição') =>
    db
      .prepare('INSERT INTO accounts (name, name_key, description) VALUES (?, ?, ?)')
      .run(name, nameKey(name), description);

  it('não permite dois nomes iguais, ignorando maiúsculas, minúsculas e acentos maiúsculos', () => {
    const { db } = open();
    insert(db, 'Ação');

    expect(() => insert(db, 'adops')).toThrow(/UNIQUE constraint failed: accounts.name_key/);
    expect(() => insert(db, 'TIME UX')).toThrow(/UNIQUE constraint failed: accounts.name_key/);
    expect(() => insert(db, 'AÇÃO')).toThrow(/UNIQUE constraint failed: accounts.name_key/);
  });

  it('trata como iguais as formas compostas e decompostas do mesmo acento', () => {
    const { db } = open();
    insert(db, 'Ação'.normalize('NFC'));

    expect(() => insert(db, 'ação'.normalize('NFD'))).toThrow(/UNIQUE constraint failed/);
  });

  it('exige a chave do nome', () => {
    const { db } = open();

    expect(() =>
      db.prepare("INSERT INTO accounts (name, description) VALUES ('Sem chave', 'x')").run(),
    ).toThrow(/NOT NULL constraint failed: accounts.name_key/);
  });

  it('exige nome entre 1 e 50 caracteres', () => {
    const { db } = open();

    expect(() => insert(db, '')).toThrow(/CHECK constraint failed/);
    expect(() => insert(db, 'a'.repeat(51))).toThrow(/CHECK constraint failed/);
    expect(() => insert(db, 'ã'.repeat(50))).not.toThrow();
  });

  it('exige descrição entre 1 e 40 caracteres', () => {
    const { db } = open();

    expect(() => insert(db, 'Nova', '')).toThrow(/CHECK constraint failed/);
    expect(() => insert(db, 'Nova', 'a'.repeat(41))).toThrow(/CHECK constraint failed/);
    expect(() => insert(db, 'Nova', 'ç'.repeat(40))).not.toThrow();
  });
});

describe('resetDatabase', () => {
  it('volta ao estado inicial, com os ids recomeçando do 1', () => {
    const { db } = open();
    db.exec("DELETE FROM accounts WHERE name = 'AdOps'");
    db.prepare(
      "INSERT INTO accounts (name, name_key, description) VALUES ('Extra', 'extra', 'x')",
    ).run();

    resetDatabase(db);

    expect(db.prepare('SELECT id, name FROM accounts ORDER BY id').all()).toEqual([
      { id: 1, name: 'Time UX' },
      { id: 2, name: 'AdOps' },
      { id: 3, name: 'TechOps' },
      { id: 4, name: 'Time Dev' },
    ]);
  });

  it('funciona com outra conexão aberta no mesmo arquivo, como a da API rodando', () => {
    const path = tempDbPath();
    const api = open(path).db;
    api.exec('DELETE FROM accounts');

    const script = open(path).db;
    resetDatabase(script);

    expect(names(api)).toEqual(['Time UX', 'AdOps', 'TechOps', 'Time Dev']);
  });
});

describe('describeLocation', () => {
  it('mostra o caminho a partir da raiz do repositório quando o banco está em apps/api', () => {
    expect(describeLocation(join(API_ROOT, 'data', 'accounts.db'))).toBe(
      'apps/api/data/accounts.db',
    );
  });

  it('mostra o caminho completo quando o banco está fora de apps/api', () => {
    const outside = join(tmpdir(), 'accounts.db');

    expect(describeLocation(outside)).toBe(outside);
  });

  it('identifica o banco em memória', () => {
    expect(describeLocation(':memory:')).toBe('em memória');
  });
});

describe('migration 2: chave normalizada do nome', () => {
  function createVersion1Database(path: string) {
    mkdirSync(dirname(path), { recursive: true });
    const db = new Database(path);
    db.exec(migrations[0] as string);
    const insert = db.prepare(
      'INSERT INTO accounts (name, description, created_at, updated_at) VALUES (?, ?, ?, ?)',
    );
    insert.run('Time UX', 'Primeira', '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z');
    insert.run('Ação', 'Segunda', '2026-01-03T00:00:00.000Z', '2026-01-03T00:00:00.000Z');
    insert.run('Excluída', 'Terceira', '2026-01-04T00:00:00.000Z', '2026-01-04T00:00:00.000Z');
    db.exec("DELETE FROM accounts WHERE name = 'Excluída'");
    db.pragma('user_version = 1');
    db.close();
  }

  it('preserva as contas, os ids e as datas, e preenche a chave do nome', () => {
    const path = tempDbPath();
    createVersion1Database(path);

    const { db, created } = open(path);

    expect(created).toBe(false);
    expect(db.pragma('user_version', { simple: true })).toBe(migrations.length);
    expect(db.prepare('SELECT * FROM accounts ORDER BY id').all()).toEqual([
      {
        id: 1,
        name: 'Time UX',
        name_key: 'time ux',
        description: 'Primeira',
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-02T00:00:00.000Z',
      },
      {
        id: 2,
        name: 'Ação',
        name_key: 'ação',
        description: 'Segunda',
        created_at: '2026-01-03T00:00:00.000Z',
        updated_at: '2026-01-03T00:00:00.000Z',
      },
    ]);
  });

  it('não reaproveita o id de uma conta excluída antes da migração', () => {
    const path = tempDbPath();
    createVersion1Database(path);

    const account = createAccountsRepository(open(path).db).create({
      name: 'Nova',
      description: 'Depois da migração',
    });

    expect(account.id).toBe(4);
  });
});

describe('unicidade com duas conexões no mesmo arquivo', () => {
  it('o banco rejeita o nome repetido gravado por outro processo', () => {
    const path = tempDbPath();
    const first = createAccountsRepository(open(path).db);
    const second = createAccountsRepository(open(path).db);

    first.create({ name: 'Ação', description: 'Primeiro processo' });

    expect(() => second.create({ name: 'AÇÃO', description: 'Segundo processo' })).toThrow(
      NameTakenError,
    );
  });
});
