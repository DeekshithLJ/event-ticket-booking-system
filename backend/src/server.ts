import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { app } from './app';
import { db } from './db';
import { secret } from './http';

async function start() {
  secret();
  await db.$queryRaw`SELECT 1`;
  const port = Number(process.env.PORT ?? 4000);
  app.listen(port, () => console.log(`API on http://localhost:${port} (PostgreSQL connected)`));
}

start().catch((err) => {
  console.error('Failed to start backend server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
