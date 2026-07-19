import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './index';
import * as path from 'path';

async function main() {
  console.log('Running migrations...');
  // Note: Drizzle-kit outputs migrations to the migrations folder inside packages/db
  await migrate(db, { migrationsFolder: path.join(__dirname, '../migrations') });
  console.log('Migrations complete.');
  await pool.end();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
