import { DatabaseError, describeLocation, openDatabase, resetDatabase } from '../db/database.js';
import { EnvError, IN_MEMORY_DATABASE, loadEnv } from '../env.js';

try {
  const env = loadEnv();
  if (env.DATABASE_PATH === IN_MEMORY_DATABASE) {
    console.log('DATABASE_PATH aponta para um banco em memória: não há nada para recriar.');
  } else {
    const { db } = openDatabase(env.DATABASE_PATH);
    resetDatabase(db);
    const total = db.prepare('SELECT count(*) FROM accounts').pluck().get();
    db.close();
    console.log(
      `✔ Banco ${describeLocation(env.DATABASE_PATH)} recriado com ${total} contas de exemplo.`,
    );
  }
} catch (error) {
  if (error instanceof EnvError || error instanceof DatabaseError) {
    console.error(`\n❌ ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
