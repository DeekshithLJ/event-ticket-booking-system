import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { app } from '../src/app';
import { db } from '../src/db';
import { secret } from '../src/http';

const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const ev = (o = {}) => ({
  code: 'E1',
  name: 'Jazz Night',
  venue: 'Hall',
  category: 'Music',
  eventDate: '2099-01-01T10:00:00Z',
  price: 250,
  availableSeats: 5,
  ...o,
});
let admin: string, user: string, other: string;

async function login(email: string, role: 'ADMIN' | 'USER') {
  await db.user.create({ data: { name: 'T', email, role, password: await bcrypt.hash('Passw0rd!', 4) } });
  return (await api().post('/api/auth/login').send({ email, password: 'Passw0rd!' })).body.token;
}
const create = async (o = {}) => (await api().post('/api/events').set(auth(admin)).send(ev(o))).body;
const book = (id: string, quantity: unknown, t = user) =>
  api().post(`/api/events/${id}/book`).set(auth(t)).send({ quantity });
const cancel = (id: string, t = user) => api().post(`/api/bookings/${id}/cancel`).set(auth(t));
const seats = async (id: string) => (await db.event.findUnique({ where: { id } }))!.availableSeats;

beforeEach(async () => {
  // Destructive: run only against a test database
  await db.booking.deleteMany();
  await db.event.deleteMany();
  await db.user.deleteMany();
  admin = await login('a@t.io', 'ADMIN');
  user = await login('u@t.io', 'USER');
  other = await login('o@t.io', 'USER');
});
afterAll(() => db.$disconnect());

describe('health & routing', () => {
  it('returns health status and 404 JSON on unknown routes', async () => {
    const h = await api().get('/api/health');
    expect(h.status).toBe(200);
    expect(h.body).toEqual({ status: 'ok', database: 'connected' });

    const missing = await api().get('/api/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe('Route not found');
  });
});

describe('auth', () => {
  it('requires a sufficiently long JWT signing secret', () => {
    const configuredSecret = process.env.JWT_SECRET;
    try {
      process.env.JWT_SECRET = 'short';
      expect(() => secret()).toThrow(/at least 32 characters/i);
    } finally {
      if (configuredSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = configuredSecret;
    }
  });

  it('registers a USER with a hashed password, ignoring a requested role', async () => {
    const r = await api()
      .post('/api/auth/register')
      .send({ name: 'N', email: 'n@t.io', password: 'Passw0rd!', role: 'ADMIN' });
    expect(r.status).toBe(201);
    const u = await db.user.findUnique({ where: { email: 'n@t.io' } });
    expect(u!.role).toBe('USER');
    expect(u!.password).not.toBe('Passw0rd!');
    expect(r.body.user.password).toBeUndefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    const r = await api()
      .post('/api/auth/register')
      .send({ name: 'Dup', email: 'u@t.io', password: 'Passw0rd!' });
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/email/i);
  });

  it('returns current user via /api/auth/me and rejects bad/expired tokens', async () => {
    const me = await api().get('/api/auth/me').set(auth(user));
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('u@t.io');
    expect(me.body.user.password).toBeUndefined();

    const expired = jwt.sign({ sub: me.body.user.id }, process.env.JWT_SECRET!, { expiresIn: -10 });
    const expRes = await api().get('/api/auth/me').set(auth(expired));
    expect(expRes.status).toBe(401);
    expect(expRes.body.error).toMatch(/expired/i);

    expect((await api().get('/api/auth/me')).status).toBe(401);
  });

  it('rejects bad credentials, bad tokens and non-admins', async () => {
    expect((await api().post('/api/auth/login').send({ email: 'u@t.io', password: 'wrong' })).status).toBe(401);
    expect((await api().get('/api/bookings/me').set(auth('junk'))).status).toBe(401);
    expect((await api().post('/api/events').set(auth(user)).send(ev())).status).toBe(403);
  });
});

describe('events', () => {
  it('rejects duplicate codes', async () => {
    await create();
    const r = await api().post('/api/events').set(auth(admin)).send(ev());
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/code/i);
  });

  it('lists upcoming only, searches with empty params, sorts, paginates, gets details, updates, adds seats and deletes', async () => {
    const e = await create({ description: 'Smooth live jazz' });
    await create({ code: 'E2', name: 'Tech Conf', category: 'Tech', price: 900, availableSeats: 15 });
    await create({ code: 'OLD', eventDate: '2000-01-01T00:00:00Z' });

    const list = await api().get('/api/events');
    expect(list.body).toHaveLength(2);
    expect(list.headers['x-total-count']).toBe('2');

    // Empty filter strings should not fail validation or treat minPrice="" as 0 when ignored
    const search = await api().get('/api/events/search?name=jazz&from=&to=&minPrice=&maxPrice=300');
    expect(search.status).toBe(200);
    expect(search.body).toHaveLength(1);

    const qSearch = await api().get('/api/events/search?q=Tech&sort=price_desc');
    expect(qSearch.status).toBe(200);
    expect(qSearch.body).toHaveLength(1);
    expect(qSearch.body[0].code).toBe('E2');

    const paged = await api().get('/api/events?sort=price_desc&page=1&limit=1');
    expect(paged.status).toBe(200);
    expect(paged.body).toHaveLength(1);
    expect(paged.body[0].code).toBe('E2');
    expect(paged.headers['x-total-count']).toBe('2');

    const cats = await api().get('/api/events/categories');
    expect(cats.status).toBe(200);
    expect(cats.body).toEqual(['Music', 'Tech']);

    expect((await api().get('/api/events/search?category=Sport')).body).toHaveLength(0);

    const detail = await api().get(`/api/events/${e.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.description).toBe('Smooth live jazz');
    expect(detail.body.totalSeats).toBe(5);
    expect((await api().get('/api/events/missing-id')).status).toBe(404);

    expect((await api().put(`/api/events/${e.id}`).set(auth(admin)).send({ venue: 'Arena' })).body.venue).toBe('Arena');
    const added = await api().post(`/api/events/${e.id}/add-seats`).set(auth(admin)).send({ seats: 3 });
    expect(added.body.availableSeats).toBe(8);
    expect(added.body.totalSeats).toBe(8);

    expect((await api().delete(`/api/events/${e.id}`).set(auth(admin))).status).toBe(204);
  });

  it('provides real admin stats and blocks deleting events with bookings', async () => {
    const e = await create({ code: 'EVT-STAT', price: 200, availableSeats: 10 });
    await create({ code: 'OLD-STAT', eventDate: '2000-01-01T00:00:00Z', availableSeats: 5 });
    await book(e.id, 3);

    expect((await api().delete(`/api/events/${e.id}`).set(auth(admin))).status).toBe(409);

    const allAdmin = await api().get('/api/events/admin/all').set(auth(admin));
    expect(allAdmin.status).toBe(200);
    expect(allAdmin.body).toHaveLength(2);
    const statEv = allAdmin.body.find((x: { code: string }) => x.code === 'EVT-STAT');
    expect(statEv.ticketsSold).toBe(3);
    expect(statEv.revenue).toBe(600);

    const stats = await api().get('/api/events/admin/stats').set(auth(admin));
    expect(stats.status).toBe(200);
    expect(stats.body).toMatchObject({
      totalEvents: 2,
      upcomingEvents: 1,
      pastEvents: 1,
      totalAvailableSeats: 12,
      totalBookings: 1,
      confirmedBookings: 1,
      cancelledBookings: 0,
      totalTicketsSold: 3,
      totalRevenue: 600,
    });

    expect((await api().get('/api/events/admin/stats').set(auth(user))).status).toBe(403);
  });
});

describe('booking', () => {
  it('saves the booking, total and seat count', async () => {
    const e = await create();
    const r = await book(e.id, 2);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ quantity: 2, totalPrice: '500', status: 'CONFIRMED' });
    expect(r.body.event.availableSeats).toBe(3);
    expect(await seats(e.id)).toBe(3);
    expect((await api().get('/api/bookings/me').set(auth(user))).body).toHaveLength(1);
    expect((await api().get('/api/bookings/admin').set(auth(admin))).body).toHaveLength(1);
  });

  it('returns 404 when booking or cancelling missing records', async () => {
    expect((await book('non-existent-event', 1)).status).toBe(404);
    expect((await cancel('non-existent-booking')).status).toBe(404);
  });

  it.each([0, -1, 1.5, '2'])('rejects quantity %s without changing seats', async (q) => {
    const e = await create();
    expect((await book(e.id, q)).status).toBe(400);
    expect(await seats(e.id)).toBe(5);
  });

  it('rejects overbooking and past events', async () => {
    const e = await create();
    const old = await create({ code: 'OLD', eventDate: '2000-01-01T00:00:00Z' });
    expect((await book(e.id, 6)).status).toBe(409);
    expect((await book(old.id, 1)).status).toBe(409);
    expect(await seats(e.id)).toBe(5);
  });

  it('never oversells under concurrency', async () => {
    const e = await create();
    const res = await Promise.all(Array.from({ length: 12 }, () => book(e.id, 1)));
    expect(res.filter((r) => r.status === 201)).toHaveLength(5);
    expect(await seats(e.id)).toBe(0);
    expect(await db.booking.count()).toBe(5);
  });

  it('lets only the owner cancel, once, restoring seats', async () => {
    const e = await create();
    const b = (await book(e.id, 2)).body;
    expect((await cancel(b.id, other)).status).toBe(403);
    const both = await Promise.all([cancel(b.id), cancel(b.id)]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seats(e.id)).toBe(5);
  });

  it('blocks cancellation after the event starts', async () => {
    const e = await create();
    const b = (await book(e.id, 1)).body;
    await db.event.update({ where: { id: e.id }, data: { eventDate: new Date('2000-01-01') } });
    expect((await cancel(b.id)).status).toBe(409);
    expect(await seats(e.id)).toBe(4);
  });
});
