import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { app } from '../src/app';
import { db } from '../src/db';

const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const ev = (o = {}) => ({ code: 'E1', name: 'Jazz Night', venue: 'Hall', category: 'Music', eventDate: '2099-01-01T10:00:00Z', price: 250, availableSeats: 5, ...o });
let admin: string, user: string, other: string;

async function login(email: string, role: 'ADMIN' | 'USER') {
  await db.user.create({ data: { name: 'T', email, role, password: await bcrypt.hash('Passw0rd!', 4) } });
  return (await api().post('/api/auth/login').send({ email, password: 'Passw0rd!' })).body.token;
}
const create = async (o = {}) => (await api().post('/api/events').set(auth(admin)).send(ev(o))).body;
const book = (id: string, quantity: unknown, t = user) => api().post(`/api/events/${id}/book`).set(auth(t)).send({ quantity });
const cancel = (id: string, t = user) => api().post(`/api/bookings/${id}/cancel`).set(auth(t));
const seats = async (id: string) => (await db.event.findUnique({ where: { id } }))!.availableSeats;

beforeEach(async () => {
  // Destructive: run only against a test database
  await db.booking.deleteMany(); await db.event.deleteMany(); await db.user.deleteMany();
  admin = await login('a@t.io', 'ADMIN'); user = await login('u@t.io', 'USER'); other = await login('o@t.io', 'USER');
});
afterAll(() => db.$disconnect());

describe('auth', () => {
  it('registers a USER with a hashed password, ignoring a requested role', async () => {
    const r = await api().post('/api/auth/register').send({ name: 'N', email: 'n@t.io', password: 'Passw0rd!', role: 'ADMIN' });
    expect(r.status).toBe(201);
    const u = await db.user.findUnique({ where: { email: 'n@t.io' } });
    expect(u!.role).toBe('USER'); expect(u!.password).not.toBe('Passw0rd!');
    expect(r.body.user.password).toBeUndefined();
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
    expect((await api().post('/api/events').set(auth(admin)).send(ev())).status).toBe(409);
  });
  it('lists upcoming only, searches, updates, adds seats and deletes', async () => {
    const e = await create(); await create({ code: 'OLD', eventDate: '2000-01-01T00:00:00Z' });
    expect((await api().get('/api/events')).body).toHaveLength(1);
    expect((await api().get('/api/events/search?name=jazz&maxPrice=300')).body).toHaveLength(1);
    expect((await api().get('/api/events/search?category=Sport')).body).toHaveLength(0);
    expect((await api().put(`/api/events/${e.id}`).set(auth(admin)).send({ venue: 'Arena' })).body.venue).toBe('Arena');
    expect((await api().post(`/api/events/${e.id}/add-seats`).set(auth(admin)).send({ seats: 3 })).body.availableSeats).toBe(8);
    expect((await api().delete(`/api/events/${e.id}`).set(auth(admin))).status).toBe(204);
  });
});

describe('booking', () => {
  it('saves the booking, total and seat count', async () => {
    const e = await create(); const r = await book(e.id, 2);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ quantity: 2, totalPrice: '500', status: 'CONFIRMED' });
    expect(await seats(e.id)).toBe(3);
    expect((await api().get('/api/bookings/me').set(auth(user))).body).toHaveLength(1);
  });
  it.each([0, -1, 1.5, '2'])('rejects quantity %s without changing seats', async (q) => {
    const e = await create();
    expect((await book(e.id, q)).status).toBe(400); expect(await seats(e.id)).toBe(5);
  });
  it('rejects overbooking and past events', async () => {
    const e = await create(); const old = await create({ code: 'OLD', eventDate: '2000-01-01T00:00:00Z' });
    expect((await book(e.id, 6)).status).toBe(409); expect((await book(old.id, 1)).status).toBe(409);
    expect(await seats(e.id)).toBe(5);
  });
  it('never oversells under concurrency', async () => {
    const e = await create();
    const res = await Promise.all(Array.from({ length: 12 }, () => book(e.id, 1)));
    expect(res.filter((r) => r.status === 201)).toHaveLength(5);
    expect(await seats(e.id)).toBe(0); expect(await db.booking.count()).toBe(5);
  });
  it('lets only the owner cancel, once, restoring seats', async () => {
    const e = await create(); const b = (await book(e.id, 2)).body;
    expect((await cancel(b.id, other)).status).toBe(403);
    const both = await Promise.all([cancel(b.id), cancel(b.id)]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seats(e.id)).toBe(5);
  });
  it('blocks cancellation after the event starts', async () => {
    const e = await create(); const b = (await book(e.id, 1)).body;
    await db.event.update({ where: { id: e.id }, data: { eventDate: new Date('2000-01-01') } });
    expect((await cancel(b.id)).status).toBe(409); expect(await seats(e.id)).toBe(4);
  });
});
