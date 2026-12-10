import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

export const API_ROOT = resolve(import.meta.dirname, '..');

export const IN_MEMORY_DATABASE = ':memory:';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test'], {
    error: 'esperado "development", "production" ou "test"',
  }),
  PORT: z.coerce
    .number({ error: 'esperado um número' })
    .int('esperado um número inteiro')
    .min(1, 'esperado entre 1 e 65535')
    .max(65535, 'esperado entre 1 e 65535'),
  DATABASE_PATH: z
    .string({ error: 'esperado o caminho do arquivo do banco, como data/accounts.db' })
    .trim()
    .min(1, 'esperado o caminho do arquivo do banco, como data/accounts.db')
    .transform((path) => (path === IN_MEMORY_DATABASE ? path : resolve(API_ROOT, path))),
});

export type Env = z.infer<typeof envSchema>;

export const ENV_FILE_PATH = resolve(API_ROOT, '.env');

export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvError';
  }
}

export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const issues = result.error.issues.map((issue) => {
    const key = String(issue.path[0]);
    const received = source[key] === undefined ? 'ausente' : `recebido "${source[key]}"`;
    return `  • ${key}: ${issue.message} (${received})`;
  });
  const hasMissing = result.error.issues.some(
    (issue) => source[String(issue.path[0])] === undefined,
  );
  const hint = hasMissing
    ? [
        '',
        '  Variáveis ausentes estão em apps/api/.env.example. O npm install só cria o .env quando ele não existe, então um .env antigo não recebe variáveis novas.',
      ]
    : [];
  throw new EnvError(['Configuração inválida em apps/api/.env:', ...issues, ...hint].join('\n'));
}

export function loadEnv(path = ENV_FILE_PATH): Env {
  if (!existsSync(path)) {
    throw new EnvError(
      'Arquivo apps/api/.env não encontrado. Rode "npm install" na raiz (ele cria o .env a partir do .env.example) ou copie o .env.example manualmente.',
    );
  }
  process.loadEnvFile(path);
  return parseEnv(process.env);
}
