import { Router } from 'express';
import { z } from 'zod';
import { db } from './db';
import { adminOnly, authenticate, HttpError, wrap } from './http';

export const bookingRouter = Router();

bookingRouter.post(
  '/events/:id/book',
  authenticate,
  wrap(async (req, res) => {
    const { quantity } = z.object({ quantity: z.number().int().min(1).max(1000000) }).parse(req.body);
    const booking = await db.$transaction(
      async (tx) => {
        // Atomic conditional update: the row lock makes overselling impossible
        const { count } = await tx.event.updateMany({
          where: { id: req.params.id, eventDate: { gt: new Date() }, availableSeats: { gte: quantity } },
          data: { availableSeats: { decrement: quantity } },
        });
        const event = await tx.event.findUnique({ where: { id: req.params.id } });
        if (!event) throw new HttpError(404, 'Event not found');
        if (!count) {
          throw new HttpError(
            409,
            event.eventDate <= new Date() ? 'This event has already started' : 'Not enough seats available',
          );
        }
        return tx.booking.create({
          data: { userId: req.user!.id, eventId: event.id, quantity, totalPrice: event.price.mul(quantity) },
          include: { event: true },
        });
      },
      { maxWait: 10000 },
    );
    res.status(201).json(booking);
  }),
);

bookingRouter.get(
  '/bookings/me',
  authenticate,
  wrap(async (req, res) => {
    res.json(
      await db.booking.findMany({
        where: { userId: req.user!.id },
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
      }),
    );
  }),
);

bookingRouter.get(
  '/bookings/admin',
  authenticate,
  adminOnly,
  wrap(async (_req, res) => {
    res.json(
      await db.booking.findMany({
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: true,
        },
        orderBy: { bookedAt: 'desc' },
        take: 100,
      }),
    );
  }),
);

bookingRouter.post(
  '/bookings/:id/cancel',
  authenticate,
  wrap(async (req, res) => {
    const result = await db.$transaction(
      async (tx) => {
        const booking = await tx.booking.findUnique({ where: { id: req.params.id }, include: { event: true } });
        if (!booking) throw new HttpError(404, 'Booking not found');
        if (booking.userId !== req.user!.id) throw new HttpError(403, 'You can only cancel your own booking');
        if (booking.event.eventDate <= new Date()) throw new HttpError(409, 'This event has already started');
        // Only one concurrent request can move CONFIRMED to CANCELLED
        const { count } = await tx.booking.updateMany({
          where: { id: booking.id, status: 'CONFIRMED' },
          data: { status: 'CANCELLED' },
        });
        if (!count) throw new HttpError(409, 'Booking is already cancelled');
        await tx.event.update({
          where: { id: booking.eventId },
          data: { availableSeats: { increment: booking.quantity } },
        });
        return tx.booking.findUnique({ where: { id: booking.id }, include: { event: true } });
      },
      { maxWait: 10000 },
    );
    res.json(result);
  }),
);
