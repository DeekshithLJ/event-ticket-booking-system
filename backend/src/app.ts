import express from 'express';
import cors from 'cors';
import { authRouter } from './auth';
import { eventRouter } from './events';
import { bookingRouter } from './bookings';
import { db } from './db';
import { errorHandler } from './http';

const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    exposedHeaders: ['X-Total-Count'],
  }),
);
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api', bookingRouter);
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});
app.use(errorHandler);
