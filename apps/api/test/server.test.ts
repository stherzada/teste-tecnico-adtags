import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/db/database.js';

const apiRoot = join(import.meta.dirname, '..');

function scriptArgs(name: string) {
  const pkg = JSON.parse(readFileSync(join(apiRoot, 'package.json'), 'utf8'));
  const [bin, ...args] = pkg.scripts[name].split(' ');
  expect(bin).toBe('node');
  return args;
}

function runServer(
  env: Record<string, string>,
  args = ['--conditions=development', '--import', 'tsx', 'src/server.ts'],
  { detached = false } = {},
) {
  const child = spawn(process.execPath, args, {
    cwd: apiRoot,
    detached,
    env: { ...process.env, DATABASE_PATH: ':memory:', ...env },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  return { child, output: () => output };
}

describe('inicialização do servidor', { timeout: 15_000 }, () => {
  it('encerra com código 1 e mensagem clara quando a configuração é inválida', async () => {
    const { child, output } = runServer({ PORT: 'abc' });

    const code = await new Promise((resolve) => child.on('exit', resolve));

    expect(code).toBe(1);
    expect(output()).toContain('Configuração inválida em apps/api/.env');
    expect(output()).toContain('PORT: esperado um número (recebido "abc")');
  });

  it('encerra com código 1 e mensagem clara quando a porta já está em uso', async () => {
    const blocker = createServer().listen(0);
    await once(blocker, 'listening');
    const { port } = blocker.address() as AddressInfo;

    try {
      const { child, output } = runServer({ PORT: String(port), NODE_ENV: 'test' });
      const code = await new Promise((resolve) => child.on('exit', resolve));

      expect(code).toBe(1);
      expect(output()).toContain(`a porta ${port} já está em uso`);
      expect(output()).not.toContain('API ouvindo');
    } finally {
      blocker.close();
    }
  });

  it('sobe com o script "dev" do package.json', async () => {
    const args = scriptArgs('dev');
    const port = String(40_000 + Math.floor(Math.random() * 10_000));
    const { child, output } = runServer({ PORT: port }, args);

    try {
      await expect
        .poll(() => output(), { timeout: 10_000, interval: 100 })
        .toContain(`API ouvindo em http://localhost:${port}`);
    } finally {
      child.kill();
    }
  });

  it('sobe e responde no /api/health com uma configuração válida', async () => {
    const port = String(40_000 + Math.floor(Math.random() * 10_000));
    const { child, output } = runServer({ PORT: port, NODE_ENV: 'test' });

    try {
      await expect
        .poll(() => output(), { timeout: 10_000, interval: 100 })
        .toContain('Banco de dados: em memória (criado com as contas de exemplo)');

      const response = await fetch(`http://localhost:${port}/api/health`);
      expect(await response.json()).toEqual({ status: 'ok' });
    } finally {
      child.kill();
    }
  });
});

describe('encerramento do servidor', { timeout: 15_000 }, () => {
  it.skipIf(process.platform === 'win32')(
    'fecha o banco no Ctrl+C do script dev, com o banco na pasta observada pelo watch',
    async () => {
      mkdirSync(join(apiRoot, 'data'), { recursive: true });
      const dir = mkdtempSync(join(apiRoot, 'data', 'test-shutdown-'));
      const path = join(dir, 'accounts.db');
      const port = String(40_000 + Math.floor(Math.random() * 10_000));
      try {
        const { child, output } = runServer(
          { PORT: port, DATABASE_PATH: path },
          scriptArgs('dev'),
          {
            detached: true,
          },
        );
        await expect
          .poll(() => output(), { timeout: 10_000, interval: 100 })
          .toContain('Banco de dados:');
        expect(existsSync(`${path}-wal`)).toBe(true);

        const exited = once(child, 'exit');
        process.kill(-child.pid!, 'SIGINT');
        await exited;

        await expect
          .poll(() => existsSync(`${path}-wal`), { timeout: 3_000, interval: 100 })
          .toBe(false);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  );
});

describe('script db:reset', () => {
  it('recria o banco do .env com as contas de exemplo', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'adtags-reset-'));
    const path = join(dir, 'accounts.db');
    try {
      const before = openDatabase(path).db;
      before.exec('DELETE FROM accounts');
      before.close();

      const { child, output } = runServer({ DATABASE_PATH: path }, scriptArgs('db:reset'));
      const code = await new Promise((resolve) => child.on('exit', resolve));

      expect(code).toBe(0);
      expect(output()).toContain('recriado com 4 contas de exemplo');
      const after = openDatabase(path).db;
      expect(after.prepare('SELECT count(*) FROM accounts').pluck().get()).toBe(4);
      after.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
