import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { api, clearDb, makeEvent, makeUser, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

describe('GET /api/admin/stats', () => {
  it('requires an authenticated administrator', async () => {
    expect((await api().get('/api/admin/stats')).status).toBe(401);
    const user = await makeUser('USER');
    expect((await api().get('/api/admin/stats').set(user.auth)).status).toBe(403);
  });

  it('aggregates all events and booking revenue from database records', async () => {
    const admin = await makeUser('ADMIN');
    const customer1 = await makeUser('USER');
    const customer2 = await makeUser('USER');
    const event1 = await makeEvent({ price: 120, availableSeats: 7, totalSeats: 10 });
    const event2 = await makeEvent({ price: 50, availableSeats: 5, totalSeats: 5 });
    await Booking.create([
      { user: customer1.user._id, event: event1._id, tickets: 3, pricePerTicket: 120, totalPrice: 360, status: 'confirmed' },
      { user: customer2.user._id, event: event1._id, tickets: 2, pricePerTicket: 100, totalPrice: 200, status: 'cancelled', cancelledAt: new Date() },
      { user: customer2.user._id, event: event2._id, tickets: 1, pricePerTicket: 50, totalPrice: 50, status: 'confirmed' },
    ]);

    const res = await api().get('/api/admin/stats').set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalEvents: 2,
      totalBookings: 3,
      confirmedBookings: 2,
      cancelledBookings: 1,
      totalAvailableSeats: 12,
      revenue: 410,
    });
    expect(await Event.countDocuments()).toBe(2);
  });
});

describe('GET /api/admin/bookings', () => {
  it('returns bookings across users to admins and rejects regular users', async () => {
    const admin = await makeUser('ADMIN');
    const first = await makeUser('USER');
    const second = await makeUser('USER');
    const event = await makeEvent();
    await Booking.create([
      { user: first.user._id, event: event._id, tickets: 2, pricePerTicket: 100, totalPrice: 200, status: 'confirmed' },
      { user: second.user._id, event: event._id, tickets: 1, pricePerTicket: 100, totalPrice: 100, status: 'cancelled', cancelledAt: new Date() },
    ]);
    expect((await api().get('/api/admin/bookings').set(first.auth)).status).toBe(403);
    const res = await api().get('/api/admin/bookings').set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((b: { userId: string }) => b.userId)).toEqual(expect.arrayContaining([String(first.user._id), String(second.user._id)]));
  });
});

describe('GET /api/admin/events', () => {
  it('lets admins manage past and upcoming events while users are forbidden', async () => {
    const admin = await makeUser('ADMIN');
    const user = await makeUser('USER');
    await makeEvent({ dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000) });
    await makeEvent();
    expect((await api().get('/api/admin/events').set(user.auth)).status).toBe(403);
    const res = await api().get('/api/admin/events').set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});
