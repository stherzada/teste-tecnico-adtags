import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test'], {
    error: 'esperado "development", "production" ou "test"',
  }),
  PORT: z.coerce
    .number({ error: 'esperado um número' })
    .int('esperado um número inteiro')
    .min(1, 'esperado entre 1 e 65535')
    .max(65535, 'esperado entre 1 e 65535'),
});

export type Env = z.infer<typeof envSchema>;

export const ENV_FILE_PATH = resolve(import.meta.dirname, '..', '.env');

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
  throw new EnvError(['Configuração inválida em apps/api/.env:', ...issues].join('\n'));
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
