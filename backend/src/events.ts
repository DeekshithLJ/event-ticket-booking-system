import { Router } from 'express';
import { z } from 'zod';
import { db } from './db';
import { adminOnly, authenticate, wrap } from './http';

const text = z.string().trim().min(1);
const event = z.object({
  code: text, name: text, venue: text, category: text,
  eventDate: z.string().datetime({ offset: true }).pipe(z.coerce.date()),
  price: z.number().nonnegative().max(99999999),
  availableSeats: z.number().int().nonnegative().max(1000000),
});
const filters = z.object({
  name: z.string(), category: z.string(), venue: z.string(),
  from: z.coerce.date(), to: z.coerce.date(),
  minPrice: z.coerce.number(), maxPrice: z.coerce.number(),
}).partial();
const like = (v?: string) => (v ? { contains: v, mode: 'insensitive' as const } : undefined);

export const eventRouter = Router();
eventRouter.get(['/', '/search'], wrap(async (req, res) => {
  const f = filters.parse(req.query);
  const now = new Date();
  res.json(await db.event.findMany({
    where: {
      name: like(f.name), venue: like(f.venue), category: like(f.category),
      eventDate: { gte: f.from && f.from > now ? f.from : now, lte: f.to },
      price: { gte: f.minPrice, lte: f.maxPrice },
    },
    orderBy: { eventDate: 'asc' },
  }));
}));
eventRouter.get('/:id', wrap(async (req, res) => {
  res.json(await db.event.findUniqueOrThrow({ where: { id: req.params.id } }));
}));
eventRouter.post('/', authenticate, adminOnly, wrap(async (req, res) => {
  res.status(201).json(await db.event.create({ data: event.parse(req.body) }));
}));
eventRouter.put('/:id', authenticate, adminOnly, wrap(async (req, res) => {
  // Seats change only through add-seats, so an edit cannot overwrite concurrent bookings
  const data = event.omit({ availableSeats: true }).partial().strict().parse(req.body);
  res.json(await db.event.update({ where: { id: req.params.id }, data }));
}));
eventRouter.delete('/:id', authenticate, adminOnly, wrap(async (req, res) => {
  await db.event.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));
eventRouter.post('/:id/add-seats', authenticate, adminOnly, wrap(async (req, res) => {
  const { seats } = z.object({ seats: z.number().int().positive().max(1000000) }).parse(req.body);
  res.json(await db.event.update({ where: { id: req.params.id }, data: { availableSeats: { increment: seats } } }));
}));
