import { ErrorRequestHandler, Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { db } from './db';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export type AuthRequest = Request & { user?: { id: string; role: 'ADMIN' | 'USER' } };

export const secret = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a secret of at least 32 characters');
  }
  return process.env.JWT_SECRET;
};

export const wrap =
  (fn: (req: AuthRequest, res: Parameters<RequestHandler>[1]) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

export const authenticate: RequestHandler = async (req: AuthRequest, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new HttpError(401, 'Authentication required');
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new HttpError(401, 'Authentication required');
    }
    const { sub } = jwt.verify(token, secret(), { algorithms: ['HS256'] }) as { sub: string };
    const user = await db.user.findUnique({ where: { id: sub }, select: { id: true, role: true } });
    if (!user) throw new HttpError(401, 'Authentication required');
    req.user = user;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new HttpError(401, 'Session expired. Please sign in again.'));
    }
    if (err instanceof HttpError) {
      return next(err);
    }
    next(new HttpError(401, 'Authentication required'));
  }
};

export const adminOnly: RequestHandler = (req: AuthRequest, _res, next) =>
  next(req.user?.role === 'ADMIN' ? undefined : new HttpError(403, 'Admin access required'));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return void res.status(400).json({ error: 'Validation failed', details: err.flatten() });
  }
  if (err instanceof HttpError) {
    return void res.status(err.status).json({ error: err.message });
  }
  if (err?.code === 'P2002') {
    const adapterCause = err.meta?.driverAdapterError?.cause;
    const targetValue =
      err.meta?.target ?? adapterCause?.constraint?.fields ?? adapterCause?.constraint?.index;
    const target = Array.isArray(targetValue) ? targetValue.join(',') : String(targetValue ?? '');
    const message = target.includes('email')
      ? 'An account with this email already exists'
      : target.includes('code')
        ? 'An event with this code already exists'
        : 'That value already exists';
    return void res.status(409).json({ error: message });
  }
  const adapterCause = err?.meta?.driverAdapterError?.cause ?? err?.cause;
  const databaseErrorCode = adapterCause?.originalCode ?? adapterCause?.code;
  if (err?.code === 'P2003' || databaseErrorCode === '23001' || databaseErrorCode === '23503') {
    return void res.status(409).json({ error: 'Events with bookings cannot be deleted' });
  }
  if (err?.code === 'P2025') {
    return void res.status(404).json({ error: 'Not found' });
  }
  if (err?.type === 'entity.parse.failed') {
    return void res.status(400).json({ error: 'Invalid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
