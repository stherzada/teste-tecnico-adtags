import { copyFileSync, existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const appsDir = join(root, 'apps');

for (const app of readdirSync(appsDir)) {
  const example = join(appsDir, app, '.env.example');
  const target = join(appsDir, app, '.env');
  if (!existsSync(example) || existsSync(target)) continue;

  copyFileSync(example, target);
  console.log(`✔ ${relative(root, target)} criado a partir do .env.example`);
}
