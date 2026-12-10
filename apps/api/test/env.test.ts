import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { EnvError, loadEnv, parseEnv } from '../src/env.js';

describe('parseEnv', () => {
  it('converte e valida uma configuração correta', () => {
    expect(parseEnv({ PORT: '3333', NODE_ENV: 'development' })).toEqual({
      PORT: 3333,
      NODE_ENV: 'development',
    });
  });

  it('rejeita porta que não é número, informando o valor recebido', () => {
    expect(() => parseEnv({ PORT: 'abc', NODE_ENV: 'development' })).toThrow(
      'PORT: esperado um número (recebido "abc")',
    );
  });

  it('rejeita porta fora do intervalo válido', () => {
    expect(() => parseEnv({ PORT: '70000', NODE_ENV: 'development' })).toThrow(
      'PORT: esperado entre 1 e 65535',
    );
  });

  it('lista todas as variáveis ausentes de uma vez', () => {
    const error = (() => {
      try {
        parseEnv({});
      } catch (e) {
        return e as Error;
      }
    })();

    expect(error).toBeInstanceOf(EnvError);
    expect(error?.message).toContain('PORT: esperado um número (ausente)');
    expect(error?.message).toContain('NODE_ENV: esperado "development", "production" ou "test"');
  });

  it('rejeita NODE_ENV desconhecido', () => {
    expect(() => parseEnv({ PORT: '3333', NODE_ENV: 'staging' })).toThrow(
      'NODE_ENV: esperado "development", "production" ou "test" (recebido "staging")',
    );
  });
});

describe('loadEnv', () => {
  it('explica como resolver quando o arquivo .env não existe', () => {
    expect(() => loadEnv(join(import.meta.dirname, 'nao-existe.env'))).toThrow(
      /apps\/api\/\.env não encontrado.*npm install/,
    );
  });
});
