import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it, vi } from 'vitest';

import { openDatabase } from '../src/db/database.js';
import { createShutdown } from '../src/shutdown.js';

async function startServer(handler: Parameters<typeof createServer>[1]) {
  const server = createServer(handler).listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return { server, url: `http://localhost:${port}` };
}

describe('createShutdown', () => {
  it('termina a requisição em andamento antes de fechar o banco e sair', async () => {
    const { db } = openDatabase(':memory:');
    const events: string[] = [];
    let release!: () => void;
    const { server, url } = await startServer((_req, res) => {
      release = () => {
        const total = db.prepare('SELECT count(*) FROM accounts').pluck().get();
        events.push('resposta enviada');
        res.end(String(total));
      };
    });
    const exit = vi.fn(() => events.push('exit'));
    const shutdown = createShutdown({ server, db, exit });

    const response = fetch(url);
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    shutdown();
    shutdown();
    expect(exit).not.toHaveBeenCalled();

    release();

    expect(await (await response).text()).toBe('4');
    await vi.waitFor(() => expect(exit).toHaveBeenCalledOnce());
    expect(exit).toHaveBeenCalledWith(0);
    expect(events).toEqual(['resposta enviada', 'exit']);
    expect(db.open).toBe(false);
  });

  it('não espera para sempre por uma requisição travada', async () => {
    const { db } = openDatabase(':memory:');
    let received = false;
    const { server, url } = await startServer(() => {
      received = true;
    });
    const exit = vi.fn();
    const shutdown = createShutdown({ server, db, exit, timeoutMs: 100 });

    const response = fetch(url).catch((error: Error) => error);
    await vi.waitFor(() => expect(received).toBe(true));
    shutdown();

    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(0), { timeout: 2_000 });
    expect(await response).toBeInstanceOf(Error);
    expect(db.open).toBe(false);
  });
});
