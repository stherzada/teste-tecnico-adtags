import { accountInputSchema, accountMessages, toFieldErrors } from '@adtags/shared';
import type { ApiErrorBody } from '@adtags/shared';
import { Router } from 'express';
import type { Request, Response } from 'express';

import { NameTakenError } from './repository.js';
import type { AccountsRepository } from './repository.js';

const notFoundBody: ApiErrorBody = {
  error: { code: 'NOT_FOUND', message: 'Conta não encontrada.' },
};

const nameTakenBody: ApiErrorBody = {
  error: {
    code: 'NAME_TAKEN',
    message: accountMessages.nameTaken,
    fields: { name: accountMessages.nameTaken },
  },
};

function parseId(req: Request): number | undefined {
  const raw = req.params.id;
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : undefined;
}

function parseInput(req: Request, res: Response) {
  const result = accountInputSchema.safeParse(req.body ?? {});
  if (result.success) return result.data;

  const body: ApiErrorBody = {
    error: {
      code: 'VALIDATION_ERROR',
      message: 'Verifique os campos destacados.',
      fields: toFieldErrors(result.error),
    },
  };
  res.status(400).json(body);
  return undefined;
}

function sendNameTaken(error: unknown, res: Response) {
  if (!(error instanceof NameTakenError)) throw error;
  res.status(409).json(nameTakenBody);
}

export function accountsRouter(accounts: AccountsRepository) {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(accounts.list());
  });

  router.post('/', (req, res) => {
    const input = parseInput(req, res);
    if (!input) return;

    try {
      const account = accounts.create(input);
      res.status(201).location(`/api/accounts/${account.id}`).json(account);
    } catch (error) {
      sendNameTaken(error, res);
    }
  });

  router.put('/:id', (req, res) => {
    const id = parseId(req);
    if (id === undefined) return void res.status(404).json(notFoundBody);

    const input = parseInput(req, res);
    if (!input) return;

    try {
      const account = accounts.update(id, input);
      if (!account) return void res.status(404).json(notFoundBody);
      res.json(account);
    } catch (error) {
      sendNameTaken(error, res);
    }
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req);
    if (id === undefined || !accounts.remove(id)) {
      return void res.status(404).json(notFoundBody);
    }
    res.status(204).end();
  });

  return router;
}
