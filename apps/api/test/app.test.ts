import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/database.js';

const app = createApp({ db: openDatabase(':memory:').db });

describe('API', () => {
  it('GET /api/health responde que está no ar', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('não expõe o framework no cabeçalho X-Powered-By', async () => {
    const response = await request(app).get('/api/health');

    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('responde 404 em JSON para rotas inexistentes', async () => {
    const response = await request(app).get('/api/nao-existe');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Rota GET /api/nao-existe não encontrada.' },
    });
  });

  it('responde 400 em JSON para corpo com JSON malformado', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
