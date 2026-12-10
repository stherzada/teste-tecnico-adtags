import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { ApiError, CONNECTION_ERROR_MESSAGE, request } from '../../api/http';
import { server } from '../msw/server';

async function captureError(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('a requisição deveria ter falhado');
}

describe('request', () => {
  it('devolve o JSON da resposta e pede JSON ao servidor', async () => {
    let accept: string | null = null;
    server.use(
      http.get('/api/ping', ({ request }) => {
        accept = request.headers.get('Accept');
        return HttpResponse.json({ ok: true });
      }),
    );

    await expect(request('/api/ping')).resolves.toEqual({ ok: true });
    expect(accept).toBe('application/json');
  });

  it('envia o corpo como JSON', async () => {
    let contentType: string | null = null;
    server.use(
      http.post('/api/ping', ({ request }) => {
        contentType = request.headers.get('Content-Type');
        return HttpResponse.json({ ok: true }, { status: 201 });
      }),
    );

    await request('/api/ping', { method: 'POST', body: JSON.stringify({ a: 1 }) });
    expect(contentType).toBe('application/json');
  });

  it('devolve undefined em 204 sem tentar ler o corpo', async () => {
    server.use(http.delete('/api/ping', () => new HttpResponse(null, { status: 204 })));

    await expect(request('/api/ping', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('transforma o erro da API em ApiError com código, mensagem e campos', async () => {
    server.use(
      http.post('/api/ping', () =>
        HttpResponse.json(
          {
            error: {
              code: 'NAME_TAKEN',
              message: 'Já existe uma conta com esse nome.',
              fields: { name: 'Já existe uma conta com esse nome.' },
            },
          },
          { status: 409 },
        ),
      ),
    );

    const error = await captureError(request('/api/ping', { method: 'POST', body: '{}' }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'NAME_TAKEN',
      message: 'Já existe uma conta com esse nome.',
      fields: { name: 'Já existe uma conta com esse nome.' },
    });
  });

  it.each([
    ['corpo que não é JSON', () => new HttpResponse('Bad Gateway', { status: 502 })],
    ['JSON fora do formato de erro', () => HttpResponse.json({ oops: true }, { status: 500 })],
    ['sucesso com corpo inválido', () => new HttpResponse('<html>', { status: 200 })],
  ])('usa a mensagem de conexão quando recebe %s', async (_, resolver) => {
    server.use(http.get('/api/ping', resolver));

    const error = await captureError(request('/api/ping'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toHaveProperty('message', CONNECTION_ERROR_MESSAGE);
  });

  it('usa a mensagem de conexão com status 0 quando a rede falha', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.error()));

    const error = await captureError(request('/api/ping'));

    expect(error).toMatchObject({ status: 0, message: CONNECTION_ERROR_MESSAGE });
  });

  it('repassa o cancelamento sem transformá-lo em erro de conexão', async () => {
    server.use(http.get('/api/ping', () => new Promise(() => {})));
    const controller = new AbortController();

    const pending = request('/api/ping', { signal: controller.signal });
    controller.abort();
    const error = await captureError(pending);

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toHaveProperty('name', 'AbortError');
  });
});
