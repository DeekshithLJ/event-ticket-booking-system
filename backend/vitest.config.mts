import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(configDirectory, '.env') });

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Set TEST_DATABASE_URL to a disposable database (tests delete all data)');
export default defineConfig({
  test: { env: { DATABASE_URL: url, JWT_SECRET: 'test-only-secret-for-local-automated-tests' } },
});
