import { ErrorRequestHandler, Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { db } from './db';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export type AuthRequest = Request & { user?: { id: string; role: 'ADMIN' | 'USER' } };

export const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};
export const wrap = (fn: (req: AuthRequest, res: Parameters<RequestHandler>[1]) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { fn(req, res).catch(next); };

export const authenticate: RequestHandler = async (req: AuthRequest, _res, next) => {
  try {
    const token = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const { sub } = jwt.verify(token, secret(), { algorithms: ['HS256'] }) as { sub: string };
    const user = await db.user.findUnique({ where: { id: sub }, select: { id: true, role: true } });
    if (!user) throw new Error();
    req.user = user; next();
  } catch { next(new HttpError(401, 'Authentication required')); }
};
export const adminOnly: RequestHandler = (req: AuthRequest, _res, next) =>
  next(req.user?.role === 'ADMIN' ? undefined : new HttpError(403, 'Admin access required'));

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return void res.status(400).json({ error: 'Validation failed', details: err.flatten() });
  if (err instanceof HttpError) return void res.status(err.status).json({ error: err.message });
  if (err.code === 'P2002') return void res.status(409).json({ error: 'That value already exists' });
  if (err.code === 'P2003') return void res.status(409).json({ error: 'Events with bookings cannot be deleted' });
  if (err.code === 'P2025') return void res.status(404).json({ error: 'Not found' });
  if (err.type === 'entity.parse.failed') return void res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
