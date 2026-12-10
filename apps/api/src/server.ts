import { createApp } from './app.js';
import { EnvError, loadEnv } from './env.js';

function start() {
  const env = loadEnv();
  const app = createApp();

  app.listen(env.PORT, (error) => {
    if (error) {
      const reason =
        'code' in error && error.code === 'EADDRINUSE'
          ? `a porta ${env.PORT} já está em uso. Altere PORT em apps/api/.env ou encerre o processo que a utiliza.`
          : error.message;
      console.error(`\n❌ Não foi possível iniciar a API: ${reason}\n`);
      process.exit(1);
    }
    console.log(`API ouvindo em http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

try {
  start();
} catch (error) {
  if (error instanceof EnvError) {
    console.error(`\n❌ ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
