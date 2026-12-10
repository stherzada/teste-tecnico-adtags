import { createApp } from './app.js';
import { DatabaseError, describeLocation, openDatabase } from './db/database.js';
import { EnvError, loadEnv } from './env.js';

function start() {
  const env = loadEnv();
  const { db, created } = openDatabase(env.DATABASE_PATH);
  const app = createApp();

  const server = app.listen(env.PORT, (error) => {
    if (error) {
      const reason =
        'code' in error && error.code === 'EADDRINUSE'
          ? `a porta ${env.PORT} já está em uso. Altere PORT em apps/api/.env ou encerre o processo que a utiliza.`
          : error.message;
      console.error(`\n❌ Não foi possível iniciar a API: ${reason}\n`);
      db.close();
      process.exit(1);
    }
    console.log(`API ouvindo em http://localhost:${env.PORT} (${env.NODE_ENV})`);
    const seeded = created ? ' (criado com as contas de exemplo)' : '';
    console.log(`Banco de dados: ${describeLocation(env.DATABASE_PATH)}${seeded}`);
  });

  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    server.close();
    db.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

try {
  start();
} catch (error) {
  if (error instanceof EnvError || error instanceof DatabaseError) {
    console.error(`\n❌ ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
