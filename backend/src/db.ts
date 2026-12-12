import path from 'node:path';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Load backend/.env regardless of whether the process is launched from repo root or backend/
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error(
    'DATABASE_URL is missing. Create backend/.env from backend/.env.example and set your PostgreSQL credentials.',
  );
}

export const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
