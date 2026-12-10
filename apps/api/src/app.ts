import express from 'express';

import { createAccountsRepository } from './accounts/repository.js';
import { accountsRouter } from './accounts/routes.js';
import type { Db } from './db/database.js';
import { errorHandler, notFound } from './errors.js';
import { healthRouter } from './routes/health.js';

export function createApp({ db }: { db: Db }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.use('/api/health', healthRouter);
  app.use('/api/accounts', accountsRouter(createAccountsRepository(db)));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
