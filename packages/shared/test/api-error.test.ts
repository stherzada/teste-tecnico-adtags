import { z } from 'zod';
import { describe, expect, it } from 'vitest';

import { isApiErrorBody, toFieldErrors } from '../src/index.js';

describe('toFieldErrors', () => {
  it('mantém só a primeira mensagem de cada campo', () => {
    const schema = z.object({
      name: z
        .string()
        .min(3, 'curto')
        .regex(/^[a-z]+$/, 'formato'),
    });
    const result = schema.safeParse({ name: 'A' });

    expect(result.success).toBe(false);
    expect(toFieldErrors(result.error!)).toEqual({ name: 'curto' });
  });

  it('ignora erros que não pertencem a um campo', () => {
    const result = z.object({}).strict().safeParse('não é objeto');

    expect(toFieldErrors(result.error!)).toEqual({});
  });
});

describe('isApiErrorBody', () => {
  it('reconhece o formato de erro da API', () => {
    expect(isApiErrorBody({ error: { code: 'NOT_FOUND', message: 'Conta não encontrada.' } })).toBe(
      true,
    );
  });

  it('reconhece um erro de validação com os campos', () => {
    expect(
      isApiErrorBody({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos.',
          fields: { name: 'Informe o nome da conta.' },
        },
      }),
    ).toBe(true);
  });

  it.each([
    null,
    'erro',
    {},
    { error: null },
    { error: { code: 'X' } },
    { error: { message: 'x' } },
    { error: { code: 'TEAPOT', message: 'código desconhecido' } },
    { error: { code: 'NOT_FOUND', message: 'x', fields: 'name' } },
    { error: { code: 'NOT_FOUND', message: 'x', fields: ['name'] } },
    { error: { code: 'VALIDATION_ERROR', message: 'x', fields: { name: 42 } } },
  ])('rejeita %j', (value) => {
    expect(isApiErrorBody(value)).toBe(false);
  });
});
