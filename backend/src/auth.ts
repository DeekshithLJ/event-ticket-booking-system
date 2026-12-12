import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { db } from './db';
import { authenticate, HttpError, secret, wrap } from './http';

const emailField = z.string().trim().email('Please enter a valid email address').toLowerCase();

const credentials = z.object({
  email: emailField,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

const session = (u: { id: string; name: string; email: string; role: string }) => ({
  token: jwt.sign({ sub: u.id }, secret(), { expiresIn: '1d' }),
  user: { id: u.id, name: u.name, email: u.email, role: u.role },
});

export const authRouter = Router();

authRouter.post(
  '/register',
  wrap(async (req, res) => {
    const { name, email, password } = credentials
      .extend({
        name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
      })
      .parse(req.body);

    const user = await db.user.create({
      data: { name, email, password: await bcrypt.hash(password, 10) },
    });
    res.status(201).json(session(user));
  }),
);

authRouter.post(
  '/login',
  wrap(async (req, res) => {
    const { email, password } = z
      .object({
        email: emailField,
        password: z.string().min(1, 'Password is required').max(72),
      })
      .parse(req.body);

    const user = await db.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new HttpError(401, 'Invalid email or password');
    }
    res.json(session(user));
  }),
);

authRouter.get(
  '/me',
  authenticate,
  wrap(async (req, res) => {
    const user = await db.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    if (!user) throw new HttpError(401, 'Authentication required');
    res.json({ user });
  }),
);
