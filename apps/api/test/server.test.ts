import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apiRoot = join(import.meta.dirname, '..');

function runServer(env: Record<string, string>, args = ['--import', 'tsx', 'src/server.ts']) {
  const child = spawn(process.execPath, args, {
    cwd: apiRoot,
    env: { ...process.env, ...env },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  return { child, output: () => output };
}

describe('inicialização do servidor', () => {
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
    const pkg = JSON.parse(readFileSync(join(apiRoot, 'package.json'), 'utf8'));
    const [bin, ...args] = pkg.scripts.dev.split(' ');
    expect(bin).toBe('node');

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
        .toContain(`API ouvindo em http://localhost:${port}`);

      const response = await fetch(`http://localhost:${port}/api/health`);
      expect(await response.json()).toEqual({ status: 'ok' });
    } finally {
      child.kill();
    }
  });
});
