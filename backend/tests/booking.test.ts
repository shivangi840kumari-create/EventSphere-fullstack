import { vi } from 'vitest';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { api, clearDb, hoursFromNow, makeEvent, makeUser, seatsOf, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

describe('POST /api/events/:id/book', () => {
  it('books valid quantities, returns 201 + confirmation, decreases seats, saves a booking record', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ price: 125.5, availableSeats: 10, totalSeats: 10 });
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 2 });
    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      userId: String(u.user._id),
      eventId: String(ev._id),
      tickets: 2,
      ticketsCount: 2,
      pricePerTicket: 125.5,
      totalPrice: 251,
      status: 'confirmed',
    });
    expect(res.body.booking.bookedAt).toEqual(expect.any(String));
    expect(res.body.availableSeats).toBe(8);
    expect(await seatsOf(ev._id)).toBe(8);

    const saved = await Booking.find({});
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ tickets: 2, totalPrice: 251, status: 'confirmed' });
    expect(String(saved[0].user)).toBe(String(u.user._id));
    expect(String(saved[0].event)).toBe(String(ev._id));
  });

  it('can book exactly all remaining seats (boundary)', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ availableSeats: 3, totalSeats: 3 });
    expect((await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 3 })).status).toBe(201);
    expect(await seatsOf(ev._id)).toBe(0);
    const again = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 });
    expect(again.status).toBe(409);
    expect(again.body.message).toMatch(/sold out/i);
  });

  it('accepts the frontend payload ({ quantity, ticketsCount })', async () => {
    const u = await makeUser();
    const ev = await makeEvent();
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ quantity: 3, ticketsCount: 3 });
    expect(res.status).toBe(201);
    expect(res.body.booking.ticketsCount).toBe(3);
    expect(res.body.availableSeats).toBe(7);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['negative', { tickets: -2 }],
    ['decimal', { tickets: 1.5 }],
    ['missing', {}],
    ['null', { tickets: null }],
    ['numeric string', { tickets: '2' }],
    ['text', { tickets: 'two' }],
    ['boolean', { tickets: true }],
    ['array', { tickets: [1] }],
    ['huge', { tickets: 1e21 }],
  ])('rejects %s ticket count with 400 and does not change seats or create bookings', async (_n, body) => {
    const u = await makeUser();
    const ev = await makeEvent();
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send(body);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toEqual(expect.any(String));
    expect(await seatsOf(ev._id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('409 when requesting more tickets than available; seats unchanged', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ availableSeats: 4, totalSeats: 10 });
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 5 });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/only 4 seats available/i);
    expect(await seatsOf(ev._id)).toBe(4);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('400 when the event date/time has already passed; seats unchanged', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ dateTime: hoursFromNow(-1) });
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already started or passed/i);
    expect(await seatsOf(ev._id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('can still book an event that starts shortly in the future', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ dateTime: new Date(Date.now() + 60_000) });
    expect((await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 })).status).toBe(201);
  });

  it('404 for unknown event, 400 for malformed id, 401 without token', async () => {
    const u = await makeUser();
    expect((await api().post('/api/events/64b7f0f0f0f0f0f0f0f0f0f0/book').set(u.auth).send({ tickets: 1 })).status).toBe(404);
    expect((await api().post('/api/events/xyz/book').set(u.auth).send({ tickets: 1 })).status).toBe(400);
    const ev = await makeEvent();
    expect((await api().post(`/api/events/${ev._id}/book`).send({ tickets: 1 })).status).toBe(401);
    expect(await seatsOf(ev._id)).toBe(10);
  });

  it('admins can book too (any authenticated user)', async () => {
    const a = await makeUser('ADMIN');
    const ev = await makeEvent();
    expect((await api().post(`/api/events/${ev._id}/book`).set(a.auth).send({ tickets: 1 })).status).toBe(201);
  });

  it('price snapshot: later price changes do not alter existing bookings', async () => {
    const u = await makeUser();
    const admin = await makeUser('ADMIN');
    const ev = await makeEvent({ price: 100 });
    const booked = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 3 });
    expect(booked.body.booking.totalPrice).toBe(300);

    const upd = await api().put(`/api/events/${ev._id}`).set(admin.auth).send({ price: 999 });
    expect(upd.status).toBe(200);
    expect(upd.body.data.price).toBe(999);

    const mine = await api().get('/api/bookings/me').set(u.auth);
    expect(mine.body.data[0]).toMatchObject({ totalPrice: 300, pricePerTicket: 100 });
    expect((await Booking.findById(booked.body.booking.id))!.totalPrice).toBe(300);

    // a NEW booking uses the new price
    const second = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 });
    expect(second.body.booking.totalPrice).toBe(999);
  });

  it('avoids floating-point drift in totals (0.1 x 3 = 0.3)', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ price: 0.1 });
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 3 });
    expect(res.body.booking.totalPrice).toBe(0.3);
  });

  it('a failure while saving the booking leaves seats unchanged (rollback / compensation)', async () => {
    const u = await makeUser();
    const ev = await makeEvent();
    const spy = vi.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('simulated write failure') as never);
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 4 });
    spy.mockRestore();
    errSpy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Internal server error'); // internals not leaked
    expect(await seatsOf(ev._id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the current user\'s bookings, newest first, with event details', async () => {
    const alice = await makeUser();
    const bob = await makeUser();
    const e1 = await makeEvent({ name: 'First', venue: 'V1' });
    const e2 = await makeEvent({ name: 'Second', venue: 'V2' });
    await api().post(`/api/events/${e1._id}/book`).set(alice.auth).send({ tickets: 1 });
    await api().post(`/api/events/${e2._id}/book`).set(alice.auth).send({ tickets: 2 });
    await api().post(`/api/events/${e1._id}/book`).set(bob.auth).send({ tickets: 3 });

    const a = await api().get('/api/bookings/me').set(alice.auth);
    expect(a.status).toBe(200);
    expect(a.body.data).toHaveLength(2);
    expect(a.body.data.every((b: any) => b.userId === String(alice.user._id))).toBe(true);
    expect(a.body.data[0]).toMatchObject({
      eventName: 'Second',
      venue: 'V2',
      ticketsCount: 2,
      totalPrice: 200,
      status: 'confirmed',
      eventId: String(e2._id),
    });
    expect(a.body.data[0].eventDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(a.body.data[0].eventTime).toMatch(/^\d{2}:\d{2}$/);
    expect(a.body.data[0].bookedAt).toEqual(expect.any(String));
    expect(a.body.data[0].event).toMatchObject({ name: 'Second', eventCode: e2.eventCode });

    const b = await api().get('/api/bookings/me').set(bob.auth);
    expect(b.body.data).toHaveLength(1);
    expect(b.body.data[0].ticketsCount).toBe(3);
  });
  it('empty list for a user with no bookings; 401 without token', async () => {
    const u = await makeUser();
    expect((await api().get('/api/bookings/me').set(u.auth)).body.data).toEqual([]);
    expect((await api().get('/api/bookings/me')).status).toBe(401);
  });
  it('includes cancelled bookings with status "cancelled"', async () => {
    const u = await makeUser();
    const ev = await makeEvent();
    const b = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 });
    await api().post(`/api/bookings/${b.body.booking.id}/cancel`).set(u.auth);
    const mine = await api().get('/api/bookings/me').set(u.auth);
    expect(mine.body.data[0].status).toBe('cancelled');
  });
});

describe('model-level guarantees', () => {
  it('Booking schema rejects invalid quantity / status', async () => {
    const u = await makeUser();
    const ev = await makeEvent();
    const base = { user: u.user._id, event: ev._id, pricePerTicket: 1, totalPrice: 1 };
    await expect(Booking.create({ ...base, tickets: 0 })).rejects.toThrow();
    await expect(Booking.create({ ...base, tickets: 1.5 })).rejects.toThrow();
    await expect(Booking.create({ ...base, tickets: 1, status: 'weird' as never })).rejects.toThrow();
  });
  it('Event schema refuses negative available seats', async () => {
    await expect(makeEvent({ availableSeats: -1 })).rejects.toThrow();
    const ev = await makeEvent();
    await expect(Event.updateOne({ _id: ev._id }, { $set: { availableSeats: -1 } }, { runValidators: true })).rejects.toThrow();
  });
});
