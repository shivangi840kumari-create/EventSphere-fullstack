import { vi } from 'vitest';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { api, clearDb, hoursFromNow, makeEvent, makeUser, seatsOf, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

async function bookOne(tickets = 3, evOver: Record<string, unknown> = {}) {
  const owner = await makeUser();
  const ev = await makeEvent(evOver);
  const res = await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets });
  expect(res.status).toBe(201);
  return { owner, ev, bookingId: res.body.booking.id as string };
}

describe('POST /api/bookings/:id/cancel', () => {
  it('owner cancels: status -> cancelled, seats restored, clear success response', async () => {
    const { owner, ev, bookingId } = await bookOne(3);
    expect(await seatsOf(ev._id)).toBe(7);
    const res = await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, message: expect.stringMatching(/cancelled/i), availableSeats: 10 });
    expect(res.body.booking).toMatchObject({ id: bookingId, status: 'cancelled' });
    expect(await seatsOf(ev._id)).toBe(10);
    const stored = await Booking.findById(bookingId);
    expect(stored!.status).toBe('cancelled');
    expect(stored!.cancelledAt).toBeInstanceOf(Date);
  });

  it('another user cannot cancel it (403); nothing changes', async () => {
    const { ev, bookingId } = await bookOne(2);
    const stranger = await makeUser();
    const res = await api().post(`/api/bookings/${bookingId}/cancel`).set(stranger.auth);
    expect(res.status).toBe(403);
    expect((await Booking.findById(bookingId))!.status).toBe('confirmed');
    expect(await seatsOf(ev._id)).toBe(8);
  });

  it('even an ADMIN cannot cancel someone else\'s booking (owner only)', async () => {
    const { ev, bookingId } = await bookOne(2);
    const admin = await makeUser('ADMIN');
    expect((await api().post(`/api/bookings/${bookingId}/cancel`).set(admin.auth)).status).toBe(403);
    expect(await seatsOf(ev._id)).toBe(8);
  });

  it('double cancellation -> 409 and seats restored only once', async () => {
    const { owner, ev, bookingId } = await bookOne(4);
    expect((await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth)).status).toBe(200);
    const second = await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth);
    expect(second.status).toBe(409);
    expect(second.body.message).toMatch(/already cancelled/i);
    expect(await seatsOf(ev._id)).toBe(10);
  });

  it('cancellation after the event has started -> 400; booking stays confirmed, seats unchanged', async () => {
    const { owner, ev, bookingId } = await bookOne(2);
    await Event.updateOne({ _id: ev._id }, { $set: { dateTime: hoursFromNow(-1) } }); // event "starts"
    const res = await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/before the event starts/i);
    expect((await Booking.findById(bookingId))!.status).toBe('confirmed');
    expect(await seatsOf(ev._id)).toBe(8);
  });

  it('404 unknown booking, 400 malformed id, 401 no token', async () => {
    const u = await makeUser();
    expect((await api().post('/api/bookings/64b7f0f0f0f0f0f0f0f0f0f0/cancel').set(u.auth)).status).toBe(404);
    expect((await api().post('/api/bookings/nope/cancel').set(u.auth)).status).toBe(400);
    expect((await api().post('/api/bookings/64b7f0f0f0f0f0f0f0f0f0f0/cancel')).status).toBe(401);
  });

  it('restored seats can be booked again', async () => {
    const owner = await makeUser();
    const ev = await makeEvent({ availableSeats: 2, totalSeats: 2 });
    const b = await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets: 2 });
    expect((await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets: 1 })).status).toBe(409);
    await api().post(`/api/bookings/${b.body.booking.id}/cancel`).set(owner.auth);
    expect((await api().post(`/api/events/${ev._id}/book`).set(owner.auth).send({ tickets: 2 })).status).toBe(201);
  });

  it('a failure while restoring seats leaves booking confirmed and seats unchanged (rollback / compensation)', async () => {
    const { owner, ev, bookingId } = await bookOne(3);
    const spy = vi.spyOn(Event, 'findOneAndUpdate').mockRejectedValueOnce(new Error('simulated failure') as never);
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth);
    spy.mockRestore();
    errSpy.mockRestore();
    expect(res.status).toBe(500);
    expect((await Booking.findById(bookingId))!.status).toBe('confirmed');
    expect(await seatsOf(ev._id)).toBe(7);
    // and the booking can still be cancelled normally afterwards
    expect((await api().post(`/api/bookings/${bookingId}/cancel`).set(owner.auth)).status).toBe(200);
    expect(await seatsOf(ev._id)).toBe(10);
  });
});
