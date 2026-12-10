import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { API_ROOT, EnvError, loadEnv, parseEnv } from '../src/env.js';

const valid = { PORT: '3333', NODE_ENV: 'development', DATABASE_PATH: 'data/accounts.db' };

describe('parseEnv', () => {
  it('converte e valida uma configuração correta', () => {
    expect(parseEnv(valid)).toEqual({
      PORT: 3333,
      NODE_ENV: 'development',
      DATABASE_PATH: resolve(API_ROOT, 'data/accounts.db'),
    });
  });

  it('resolve DATABASE_PATH a partir de apps/api, e não da pasta de onde o comando foi rodado', () => {
    expect(parseEnv({ ...valid, DATABASE_PATH: './banco.db' }).DATABASE_PATH).toBe(
      join(API_ROOT, 'banco.db'),
    );
  });

  it('mantém ":memory:" como banco em memória', () => {
    expect(parseEnv({ ...valid, DATABASE_PATH: ':memory:' }).DATABASE_PATH).toBe(':memory:');
  });

  it('rejeita DATABASE_PATH vazio', () => {
    expect(() => parseEnv({ ...valid, DATABASE_PATH: '  ' })).toThrow(
      'DATABASE_PATH: esperado o caminho do arquivo do banco, como data/accounts.db',
    );
  });

  it('aponta o .env.example quando falta alguma variável', () => {
    const withoutDatabase = { PORT: valid.PORT, NODE_ENV: valid.NODE_ENV };

    expect(() => parseEnv(withoutDatabase)).toThrow(
      'Variáveis ausentes estão em apps/api/.env.example',
    );
    expect(() => parseEnv({ ...valid, PORT: 'abc' })).not.toThrow(/\.env\.example/);
  });

  it('rejeita porta que não é número, informando o valor recebido', () => {
    expect(() => parseEnv({ ...valid, PORT: 'abc' })).toThrow(
      'PORT: esperado um número (recebido "abc")',
    );
  });

  it('rejeita porta fora do intervalo válido', () => {
    expect(() => parseEnv({ ...valid, PORT: '70000' })).toThrow('PORT: esperado entre 1 e 65535');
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
    expect(() => parseEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(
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
