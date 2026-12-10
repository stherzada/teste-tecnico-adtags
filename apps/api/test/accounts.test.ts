import { accountMessages, isApiErrorBody } from '@adtags/shared';
import type { Account } from '@adtags/shared';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/database.js';
import type { Db } from '../src/db/database.js';

let db: Db;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  db = openDatabase(':memory:').db;
  app = createApp({ db });
});

afterEach(() => {
  db.close();
  vi.useRealTimers();
});

const names = async () =>
  (await request(app).get('/api/accounts')).body.map((account: Account) => account.name);

function expectError(
  response: request.Response,
  status: number,
  code: string,
  fields?: Record<string, string>,
) {
  expect(response.status).toBe(status);
  expect(isApiErrorBody(response.body)).toBe(true);
  expect(response.body.error.code).toBe(code);
  if (fields) expect(response.body.error.fields).toEqual(fields);
}

describe('GET /api/accounts', () => {
  it('lista as contas na ordem de criação, no formato do pacote compartilhado', async () => {
    const response = await request(app).get('/api/accounts');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(4);
    expect(response.body[0]).toEqual({
      id: 1,
      name: 'Time UX',
      description: 'Descrição da conta.',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(await names()).toEqual(['Time UX', 'AdOps', 'TechOps', 'Time Dev']);
  });
});

describe('POST /api/accounts', () => {
  it('cria a conta, sem espaços nas pontas, e responde 201 com o endereço dela', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00.000Z') });

    const response = await request(app)
      .post('/api/accounts')
      .send({ name: '  Financeiro ', description: ' Contas do financeiro ' });

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe('/api/accounts/5');
    expect(response.body).toEqual({
      id: 5,
      name: 'Financeiro',
      description: 'Contas do financeiro',
      createdAt: '2026-12-10T12:00:00.000Z',
      updatedAt: '2026-12-10T12:00:00.000Z',
    });
    expect(await names()).toContain('Financeiro');
  });

  it('ignora campos que o cliente não pode definir, como o id', async () => {
    const response = await request(app)
      .post('/api/accounts')
      .send({ id: 1, name: 'Nova', description: 'Descrição', createdAt: '2000-01-01' });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(5);
    expect(response.body.createdAt).not.toBe('2000-01-01');
  });

  it('responde 400 com o erro de cada campo', async () => {
    const response = await request(app)
      .post('/api/accounts')
      .send({ name: ' ', description: 'x'.repeat(41) });

    expectError(response, 400, 'VALIDATION_ERROR', {
      name: accountMessages.nameRequired,
      description: accountMessages.descriptionTooLong,
    });
    expect(await names()).toHaveLength(4);
  });

  it.each([
    ['sem corpo', undefined],
    ['com um JSON que não é objeto', ['AdOps']],
  ])('responde 400 apontando os campos obrigatórios quando chega %s', async (_case, body) => {
    const response = await request(app).post('/api/accounts').send(body);

    expectError(response, 400, 'VALIDATION_ERROR');
  });

  it.each([
    ['com outra caixa', 'adops'],
    ['com espaços nas pontas', ' AdOps '],
  ])('responde 409 para nome já usado %s', async (_case, name) => {
    const response = await request(app)
      .post('/api/accounts')
      .send({ name, description: 'Descrição' });

    expectError(response, 409, 'NAME_TAKEN', { name: accountMessages.nameTaken });
    expect(await names()).toHaveLength(4);
  });

  it('compara nomes acentuados sem diferenciar maiúsculas e minúsculas', async () => {
    await request(app).post('/api/accounts').send({ name: 'Ação', description: 'Descrição' });

    const response = await request(app)
      .post('/api/accounts')
      .send({ name: 'AÇÃO', description: 'Descrição' });

    expectError(response, 409, 'NAME_TAKEN');
  });
});

describe('PUT /api/accounts/:id', () => {
  it('atualiza nome e descrição e registra a data da alteração', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-11T09:30:00.000Z') });
    const before = (await request(app).get('/api/accounts')).body[1] as Account;

    const response = await request(app)
      .put('/api/accounts/2')
      .send({ name: 'Ad Operations', description: 'Operação de anúncios' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: 2,
      name: 'Ad Operations',
      description: 'Operação de anúncios',
      createdAt: before.createdAt,
      updatedAt: '2026-12-11T09:30:00.000Z',
    });
  });

  it('permite mudar só a caixa do próprio nome', async () => {
    const response = await request(app)
      .put('/api/accounts/2')
      .send({ name: 'ADOPS', description: 'Descrição da conta.' });

    expect(response.status).toBe(200);
    expect(response.body.name).toBe('ADOPS');
  });

  it('responde 409 ao usar o nome de outra conta', async () => {
    const response = await request(app)
      .put('/api/accounts/2')
      .send({ name: 'techops', description: 'Descrição' });

    expectError(response, 409, 'NAME_TAKEN');
    expect(await names()).toEqual(['Time UX', 'AdOps', 'TechOps', 'Time Dev']);
  });

  it('responde 400 com dados inválidos, sem alterar a conta', async () => {
    const response = await request(app).put('/api/accounts/2').send({ name: 'Novo nome' });

    expectError(response, 400, 'VALIDATION_ERROR', {
      description: accountMessages.descriptionRequired,
    });
    expect(await names()).toContain('AdOps');
  });

  it.each(['99', '0', '-1', '1.5', 'abc', '99999999999999999999'])(
    'responde 404 para o id "%s"',
    async (id) => {
      const response = await request(app)
        .put(`/api/accounts/${id}`)
        .send({ name: 'Nome', description: 'Descrição' });

      expectError(response, 404, 'NOT_FOUND');
    },
  );
});

describe('DELETE /api/accounts/:id', () => {
  it('exclui a conta e responde 204 sem corpo', async () => {
    const response = await request(app).delete('/api/accounts/2');

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(await names()).toEqual(['Time UX', 'TechOps', 'Time Dev']);
  });

  it('responde 404 ao excluir uma conta que não existe mais', async () => {
    await request(app).delete('/api/accounts/2');

    expectError(await request(app).delete('/api/accounts/2'), 404, 'NOT_FOUND');
    expectError(await request(app).delete('/api/accounts/abc'), 404, 'NOT_FOUND');
  });

  it('não reaproveita o id de uma conta excluída', async () => {
    await request(app).delete('/api/accounts/4');

    const response = await request(app)
      .post('/api/accounts')
      .send({ name: 'Nova', description: 'Descrição' });

    expect(response.body.id).toBe(5);
  });

  it('libera o nome da conta excluída para uma nova conta', async () => {
    await request(app).delete('/api/accounts/2');

    const response = await request(app)
      .post('/api/accounts')
      .send({ name: 'AdOps', description: 'Recriada' });

    expect(response.status).toBe(201);
  });
});
