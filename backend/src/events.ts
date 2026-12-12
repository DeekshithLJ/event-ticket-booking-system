import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { db } from './db';
import { adminOnly, authenticate, HttpError, wrap } from './http';

const text = z.string().trim().min(1);
const optionalImageUrl = z
  .union([z.string().trim().url('Image URL must be a valid URL').max(500), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v === '' ? null : v));

const optionalDescription = z
  .union([z.string().trim().max(2000), z.null()])
  .optional()
  .transform((v) => (v === '' ? null : v));

const eventSchema = z.object({
  code: text.max(40),
  name: text.max(120),
  venue: text.max(160),
  category: text.max(60),
  description: optionalDescription,
  imageUrl: optionalImageUrl,
  eventDate: z.string().datetime({ offset: true }).pipe(z.coerce.date()),
  price: z.number().nonnegative().max(99999999),
  availableSeats: z.number().int().nonnegative().max(1000000),
});

const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);

const optionalDate = z.preprocess(emptyToUndefined, z.coerce.date().optional());
const optionalEndDate = z.preprocess((v) => {
  if (v === '' || v === null || v === undefined) return undefined;
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim())) {
    return new Date(`${v.trim()}T23:59:59.999Z`);
  }
  return v;
}, z.coerce.date().optional());
const optionalNumber = z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional());
const optionalPositiveInt = z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional());

const filtersSchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  name: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  category: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  venue: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  from: optionalDate,
  to: optionalEndDate,
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'seats_desc']).optional(),
  ),
  page: optionalPositiveInt,
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).optional()),
});

const like = (v?: string) => (v ? { contains: v, mode: 'insensitive' as const } : undefined);

const sortOrderMap: Record<string, Prisma.EventOrderByWithRelationInput> = {
  date_asc: { eventDate: 'asc' },
  date_desc: { eventDate: 'desc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  seats_desc: { availableSeats: 'desc' },
};

export const eventRouter = Router();

eventRouter.get(
  '/categories',
  wrap(async (_req, res) => {
    const rows = await db.event.findMany({
      where: { eventDate: { gte: new Date() } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });
    res.json(rows.map((r) => r.category));
  }),
);

eventRouter.get(
  '/admin/all',
  authenticate,
  adminOnly,
  wrap(async (_req, res) => {
    const [events, bookingStats] = await Promise.all([
      db.event.findMany({ orderBy: { eventDate: 'asc' } }),
      db.booking.groupBy({
        by: ['eventId'],
        where: { status: 'CONFIRMED' },
        _sum: { quantity: true, totalPrice: true },
        _count: { _all: true },
      }),
    ]);

    const statsByEvent = new Map(
      bookingStats.map((s) => [
        s.eventId,
        {
          confirmedBookings: s._count._all,
          ticketsSold: s._sum.quantity ?? 0,
          revenue: Number(s._sum.totalPrice ?? 0),
        },
      ]),
    );

    res.json(
      events.map((ev) => ({
        ...ev,
        confirmedBookings: statsByEvent.get(ev.id)?.confirmedBookings ?? 0,
        ticketsSold: statsByEvent.get(ev.id)?.ticketsSold ?? 0,
        revenue: statsByEvent.get(ev.id)?.revenue ?? 0,
      })),
    );
  }),
);

eventRouter.get(
  '/admin/stats',
  authenticate,
  adminOnly,
  wrap(async (_req, res) => {
    const now = new Date();
    const [events, confirmedAgg, cancelledCount, bookingsByEvent] = await Promise.all([
      db.event.findMany({
        select: { id: true, category: true, eventDate: true, availableSeats: true },
      }),
      db.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _count: { _all: true },
        _sum: { quantity: true, totalPrice: true },
      }),
      db.booking.count({ where: { status: 'CANCELLED' } }),
      db.booking.groupBy({
        by: ['eventId'],
        where: { status: 'CONFIRMED' },
        _sum: { quantity: true, totalPrice: true },
      }),
    ]);

    const bookingMap = new Map(
      bookingsByEvent.map((b) => [
        b.eventId,
        { ticketsSold: b._sum.quantity ?? 0, revenue: Number(b._sum.totalPrice ?? 0) },
      ]),
    );

    let upcomingEvents = 0;
    let pastEvents = 0;
    let soldOutEvents = 0;
    let totalAvailableSeats = 0;
    const categoryMap = new Map<
      string,
      { category: string; eventCount: number; availableSeats: number; ticketsSold: number; revenue: number }
    >();

    for (const ev of events) {
      if (ev.eventDate >= now) {
        upcomingEvents += 1;
        if (ev.availableSeats === 0) soldOutEvents += 1;
      } else {
        pastEvents += 1;
      }
      totalAvailableSeats += ev.availableSeats;

      const b = bookingMap.get(ev.id) ?? { ticketsSold: 0, revenue: 0 };
      const existing = categoryMap.get(ev.category) ?? {
        category: ev.category,
        eventCount: 0,
        availableSeats: 0,
        ticketsSold: 0,
        revenue: 0,
      };
      existing.eventCount += 1;
      existing.availableSeats += ev.availableSeats;
      existing.ticketsSold += b.ticketsSold;
      existing.revenue += b.revenue;
      categoryMap.set(ev.category, existing);
    }

    const confirmedBookings = confirmedAgg._count._all;
    res.json({
      totalEvents: events.length,
      upcomingEvents,
      pastEvents,
      soldOutEvents,
      totalAvailableSeats,
      totalBookings: confirmedBookings + cancelledCount,
      confirmedBookings,
      cancelledBookings: cancelledCount,
      totalTicketsSold: confirmedAgg._sum.quantity ?? 0,
      totalRevenue: Number(confirmedAgg._sum.totalPrice ?? 0),
      categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
    });
  }),
);

eventRouter.get(
  ['/', '/search'],
  wrap(async (req, res) => {
    const f = filtersSchema.parse(req.query);
    if (f.from && f.to && f.from > f.to) {
      throw new HttpError(400, '"from" date must be earlier than or equal to "to" date');
    }
    if (f.minPrice !== undefined && f.maxPrice !== undefined && f.minPrice > f.maxPrice) {
      throw new HttpError(400, 'Minimum price cannot exceed maximum price');
    }

    const now = new Date();
    const where: Prisma.EventWhereInput = {
      name: like(f.name),
      venue: like(f.venue),
      category: like(f.category),
      ...(f.q
        ? {
            OR: [{ name: like(f.q) }, { venue: like(f.q) }, { category: like(f.q) }, { code: like(f.q) }],
          }
        : {}),
      eventDate: {
        gte: f.from && f.from > now ? f.from : now,
        lte: f.to,
      },
      price: {
        gte: f.minPrice,
        lte: f.maxPrice,
      },
    };

    const orderBy = sortOrderMap[f.sort ?? 'date_asc'];
    const usePagination = f.page !== undefined || f.limit !== undefined;
    const take = usePagination ? (f.limit ?? 12) : undefined;
    const skip = usePagination ? ((f.page ?? 1) - 1) * (take ?? 12) : undefined;

    const [total, items] = await Promise.all([
      db.event.count({ where }),
      db.event.findMany({ where, orderBy, skip, take }),
    ]);

    res.setHeader('X-Total-Count', String(total));
    res.json(items);
  }),
);

eventRouter.get(
  '/:id',
  wrap(async (req, res) => {
    res.json(await db.event.findUniqueOrThrow({ where: { id: req.params.id } }));
  }),
);

eventRouter.post(
  '/',
  authenticate,
  adminOnly,
  wrap(async (req, res) => {
    const parsed = eventSchema.parse(req.body);
    const created = await db.event.create({
      data: {
        ...parsed,
        totalSeats: parsed.availableSeats,
      },
    });
    res.status(201).json(created);
  }),
);

eventRouter.put(
  '/:id',
  authenticate,
  adminOnly,
  wrap(async (req, res) => {
    // Seats change only through add-seats, so an edit cannot overwrite concurrent bookings
    const data = eventSchema.omit({ availableSeats: true }).partial().strict().parse(req.body);
    if (Object.keys(data).length === 0) {
      throw new HttpError(400, 'At least one field must be provided to update');
    }
    res.json(await db.event.update({ where: { id: req.params.id }, data }));
  }),
);

eventRouter.delete(
  '/:id',
  authenticate,
  adminOnly,
  wrap(async (req, res) => {
    await db.event.delete({ where: { id: req.params.id } });
    res.status(204).end();
  }),
);

eventRouter.post(
  '/:id/add-seats',
  authenticate,
  adminOnly,
  wrap(async (req, res) => {
    const { seats } = z.object({ seats: z.number().int().positive().max(1000000) }).parse(req.body);
    const updated = await db.$transaction(async (tx) => {
      const existing = await tx.event.findUnique({ where: { id: req.params.id } });
      if (!existing) throw new HttpError(404, 'Event not found');
      return tx.event.update({
        where: { id: req.params.id },
        data: {
          availableSeats: { increment: seats },
          totalSeats: existing.totalSeats !== null ? { increment: seats } : existing.availableSeats + seats,
        },
      });
    });
    res.json(updated);
  }),
);
