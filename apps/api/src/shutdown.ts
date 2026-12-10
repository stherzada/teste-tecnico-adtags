import type { Server } from 'node:http';

import type { Db } from './db/database.js';

interface ShutdownOptions {
  server: Server;
  db: Db;
  exit?: (code: number) => void;
  timeoutMs?: number;
}

export function createShutdown({
  server,
  db,
  exit = (code) => process.exit(code),
  timeoutMs = 5_000,
}: ShutdownOptions) {
  let closing = false;

  server.prependListener('request', (_req, res) => {
    if (closing) res.setHeader('Connection', 'close');
    res.on('finish', () => {
      if (closing) server.closeIdleConnections();
    });
  });

  return () => {
    if (closing) return;
    closing = true;

    const forceClose = setTimeout(() => server.closeAllConnections(), timeoutMs);
    forceClose.unref();

    server.close(() => {
      clearTimeout(forceClose);
      db.close();
      exit(0);
    });
  };
}
