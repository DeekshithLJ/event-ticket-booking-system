import express from 'express';
import cors from 'cors';
import { authRouter } from './auth';
import { eventRouter } from './events';
import { bookingRouter } from './bookings';
import { errorHandler } from './http';

export const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api', bookingRouter);
app.use(errorHandler);
