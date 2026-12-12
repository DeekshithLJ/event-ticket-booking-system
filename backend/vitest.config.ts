import 'dotenv/config';
import { defineConfig } from 'vitest/config';

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error('Set TEST_DATABASE_URL to a disposable database (tests delete all data)');
export default defineConfig({ test: { env: { DATABASE_URL: url, JWT_SECRET: 'test-only' } } });
