import { describe, expect, it } from 'vitest';

import {
  accountInputSchema,
  accountMessages,
  ACCOUNT_DESCRIPTION_MAX_LENGTH,
  ACCOUNT_NAME_MAX_LENGTH,
  toFieldErrors,
} from '../src/index.js';

function fieldErrors(input: unknown) {
  const result = accountInputSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

describe('accountInputSchema', () => {
  it('aceita uma conta válida e remove espaços nas pontas', () => {
    expect(
      accountInputSchema.parse({ name: '  AdOps ', description: ' Time de anúncios  ' }),
    ).toEqual({
      name: 'AdOps',
      description: 'Time de anúncios',
    });
  });

  it('descarta campos desconhecidos', () => {
    expect(
      accountInputSchema.parse({ name: 'AdOps', description: 'Descrição', id: 99, admin: true }),
    ).toEqual({ name: 'AdOps', description: 'Descrição' });
  });

  it.each([
    ['ausentes', {}],
    ['vazios', { name: '', description: '' }],
    ['só com espaços', { name: '   ', description: '\t ' }],
    ['de outro tipo', { name: 42, description: null }],
  ])('exige nome e descrição quando eles estão %s', (_case, input) => {
    expect(fieldErrors(input)).toEqual({
      name: accountMessages.nameRequired,
      description: accountMessages.descriptionRequired,
    });
  });

  it(`aceita nome com até ${ACCOUNT_NAME_MAX_LENGTH} caracteres, contando acentos como um caractere`, () => {
    const name = 'ã'.repeat(ACCOUNT_NAME_MAX_LENGTH);

    expect(fieldErrors({ name, description: 'Descrição' })).toEqual({});
    expect(fieldErrors({ name: `${name}a`, description: 'Descrição' })).toEqual({
      name: 'O nome deve ter no máximo 50 caracteres.',
    });
  });

  it(`aceita descrição com até ${ACCOUNT_DESCRIPTION_MAX_LENGTH} caracteres`, () => {
    const description = 'ç'.repeat(ACCOUNT_DESCRIPTION_MAX_LENGTH);

    expect(fieldErrors({ name: 'AdOps', description })).toEqual({});
    expect(fieldErrors({ name: 'AdOps', description: `${description}c` })).toEqual({
      description: 'A descrição deve ter no máximo 40 caracteres.',
    });
  });

  it('conta o tamanho depois de remover os espaços das pontas', () => {
    const name = ` ${'a'.repeat(ACCOUNT_NAME_MAX_LENGTH)} `;

    expect(fieldErrors({ name, description: 'Descrição' })).toEqual({});
  });
});
