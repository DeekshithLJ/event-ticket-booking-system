import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from './db';
import { HttpError, secret, wrap } from './http';

const credentials = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(8).max(72) });
const session = (u: { id: string; name: string; email: string; role: string }) => ({
  token: jwt.sign({ sub: u.id }, secret(), { expiresIn: '1d' }),
  user: { id: u.id, name: u.name, email: u.email, role: u.role },
});

export const authRouter = Router();
authRouter.post('/register', wrap(async (req, res) => {
  const { name, email, password } = credentials.extend({ name: z.string().trim().min(1) }).parse(req.body);
  const user = await db.user.create({ data: { name, email, password: await bcrypt.hash(password, 10) } });
  res.status(201).json(session(user));
}));
authRouter.post('/login', wrap(async (req, res) => {
  const { email, password } = z.object({ email: z.string().toLowerCase(), password: z.string() }).parse(req.body);
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw new HttpError(401, 'Invalid email or password');
  res.json(session(user));
}));
