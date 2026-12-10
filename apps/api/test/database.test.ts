import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
    db.prepare('INSERT INTO accounts (name, description) VALUES (?, ?)').run(name, description);

  it('não permite dois nomes iguais, ignorando maiúsculas e minúsculas', () => {
    const { db } = open();

    expect(() => insert(db, 'adops')).toThrow(/UNIQUE constraint failed: accounts.name/);
    expect(() => insert(db, 'TIME UX')).toThrow(/UNIQUE constraint failed: accounts.name/);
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
    db.prepare("INSERT INTO accounts (name, description) VALUES ('Extra', 'x')").run();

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
