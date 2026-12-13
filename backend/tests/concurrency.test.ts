import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { api, clearDb, makeEvent, makeUser, seatsOf, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

describe('concurrent bookings (no overbooking)', () => {
  it('30 simultaneous 1-ticket requests for 5 seats -> exactly 5 succeed, 25 get 409, seats end at 0', async () => {
    const users = await Promise.all(Array.from({ length: 30 }, () => makeUser()));
    const ev = await makeEvent({ availableSeats: 5, totalSeats: 5 });
    const results = await Promise.all(users.map((u) => api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(25);
    expect(results.some((r) => r.status >= 500)).toBe(false);
    expect(await seatsOf(ev._id)).toBe(0);
    const confirmed = await Booking.find({ event: ev._id, status: 'confirmed' });
    expect(confirmed).toHaveLength(5);
    expect(confirmed.reduce((s, b) => s + b.tickets, 0)).toBe(5);
  });

  it('mixed quantities never oversell: sold + remaining == initial and remaining >= 0', async () => {
    const users = await Promise.all(Array.from({ length: 24 }, () => makeUser()));
    const ev = await makeEvent({ availableSeats: 20, totalSeats: 20 });
    const sizes = users.map((_, i) => (i % 4) + 1); // 1..4
    const results = await Promise.all(users.map((u, i) => api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: sizes[i] })));
    const sold = results.reduce((s, r, i) => s + (r.status === 201 ? sizes[i] : 0), 0);
    const remaining = await seatsOf(ev._id);
    expect(remaining).toBeGreaterThanOrEqual(0);
    expect(sold + remaining).toBe(20);
    const stored = (await Booking.find({ event: ev._id })).reduce((s, b) => s + b.tickets, 0);
    expect(stored).toBe(sold);
    expect(results.every((r) => [201, 409].includes(r.status))).toBe(true);
  });

  it('one user firing many parallel requests is also safe', async () => {
    const u = await makeUser();
    const ev = await makeEvent({ availableSeats: 3, totalSeats: 3 });
    const results = await Promise.all(Array.from({ length: 10 }, () => api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(await seatsOf(ev._id)).toBe(0);
  });
});

describe('concurrent cancellations (exactly-once restoration)', () => {
  it('15 simultaneous cancels of the same booking -> one 200, fourteen 409, seats restored once', async () => {
    const owner = await makeUser();
    const ev = await makeEvent({ availableSeats: 10, totalSeats: 10 });
    const b = await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets: 4 });
    expect(await seatsOf(ev._id)).toBe(6);

    const results = await Promise.all(Array.from({ length: 15 }, () => api().post(`/api/bookings/${b.body.booking.id}/cancel`).set(owner.auth)));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(14);
    expect(results.some((r) => r.status >= 500)).toBe(false);
    expect(await seatsOf(ev._id)).toBe(10); // 6 + 4, not 6 + 4*15
    expect((await Event.findById(ev._id))!.availableSeats).toBeLessThanOrEqual(10);
  });

  it('cancelling several different bookings concurrently restores each exactly once', async () => {
    const ev = await makeEvent({ availableSeats: 20, totalSeats: 20 });
    const owners = await Promise.all(Array.from({ length: 5 }, () => makeUser()));
    const bookings = await Promise.all(
      owners.map(async (o) => ({ o, id: (await api().post(`/api/events/${ev._id}/book`).set(o.auth).send({ tickets: 2 })).body.booking.id as string }))
    );
    expect(await seatsOf(ev._id)).toBe(10);
    // every booking is cancelled 3x in parallel
    const calls = bookings.flatMap(({ o, id }) => Array.from({ length: 3 }, () => api().post(`/api/bookings/${id}/cancel`).set(o.auth)));
    const results = await Promise.all(calls);
    expect(results.filter((r) => r.status === 200)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(10);
    expect(await seatsOf(ev._id)).toBe(20);
  });

  it('simultaneous booking + cancelling keeps the seat ledger consistent', async () => {
    const owner = await makeUser();
    const ev = await makeEvent({ availableSeats: 4, totalSeats: 4 });
    const first = await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets: 4 });
    const buyers = await Promise.all(Array.from({ length: 6 }, () => makeUser()));
    const ops = [
      api().post(`/api/bookings/${first.body.booking.id}/cancel`).set(owner.auth),
      ...buyers.map((b) => api().post(`/api/events/${ev._id}/book`).set(b.auth).send({ tickets: 1 })),
    ];
    await Promise.all(ops);
    const confirmedSeats = (await Booking.find({ event: ev._id, status: 'confirmed' })).reduce((s, b) => s + b.tickets, 0);
    expect(await seatsOf(ev._id)).toBe(4 - confirmedSeats);
    expect(confirmedSeats).toBeLessThanOrEqual(4);
  });
});
