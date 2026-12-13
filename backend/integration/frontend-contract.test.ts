// Runs the REAL frontend service layer (src/services/*, src/utils/*) against the REAL running backend.
import { beforeAll, describe, expect, it } from 'vitest';

const store: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
};
const setSession = (s: unknown) => { store['eventsphere_auth_session'] = JSON.stringify(s); };

let auth: typeof import('./src/services/authService');
let ev: typeof import('./src/services/eventService');
let bk: typeof import('./src/services/bookingService');
let rules: typeof import('./src/utils/businessRules');

beforeAll(async () => {
  auth = await import('./src/services/authService');
  ev = await import('./src/services/eventService');
  bk = await import('./src/services/bookingService');
  rules = await import('./src/utils/businessRules');
});

const stamp = Date.now();
describe('frontend services <-> backend', () => {
  let adminEvent: any;
  it('register (frontend payload) returns a session; duplicate shows the backend message', async () => {
    const s = await auth.registerUser({ fullName: 'Frontend User', email: `fe${stamp}@example.com`, password: 'secret1', confirmPassword: 'secret1' });
    expect(s).toMatchObject({ fullName: 'Frontend User', email: `fe${stamp}@example.com`, role: 'USER' });
    expect(s!.token.length).toBeGreaterThan(20);
    await expect(auth.registerUser({ fullName: 'Frontend User', email: `fe${stamp}@example.com`, password: 'secret1', confirmPassword: 'secret1' })).rejects.toThrow(/already registered/i);
  });
  it('wrong password surfaces the backend message', async () => {
    await expect(auth.loginUser({ email: 'admin@eventsphere.test', password: 'nope-nope' })).rejects.toThrow(/invalid email or password/i);
  });
  it('admin: login, create, update, add seats; user cannot', async () => {
    const admin = await auth.loginUser({ email: 'admin@eventsphere.test', password: 'Admin@12345' });
    expect(admin.role).toBe('ADMIN');
    setSession(admin);
    const input = { eventCode: `FE-${stamp}`, name: `Frontend Gig ${stamp}`, description: 'd', venue: 'Hall 1', category: 'Concert' as const, date: '2031-03-10', time: '19:00', price: 20, availableSeats: 5 };
    adminEvent = await ev.createEvent(input);
    expect(adminEvent).toMatchObject({ eventCode: `FE-${stamp}`, date: '2031-03-10', time: '19:00', price: 20, availableSeats: 5, totalSeats: 5, category: 'Concert' });
    await expect(ev.createEvent(input)).rejects.toThrow(/already exists/i);
    const upd = await ev.updateEvent(adminEvent.id, { ...input, name: `Frontend Gig ${stamp} v2`, price: 25, availableSeats: 5 });
    expect(upd).toMatchObject({ name: `Frontend Gig ${stamp} v2`, price: 25 });
    const more = await ev.addEventSeats(adminEvent.id, 3);
    expect(more).toMatchObject({ availableSeats: 8, totalSeats: 8 });
    await expect(ev.addEventSeats(adminEvent.id, 0)).rejects.toThrow(/at least 1/i);

    const user = await auth.loginUser({ email: `fe${stamp}@example.com`, password: 'secret1' });
    setSession(user);
    await expect(ev.createEvent(input)).rejects.toThrow(/admin access required/i);
  });
  it('user: list, search, book, history, cancel — and the frontend business rules agree with the API', async () => {
    const user = await auth.loginUser({ email: `fe${stamp}@example.com`, password: 'secret1' });
    setSession(user);
    const all = await ev.fetchAllEvents();
    const mine = all.find((e) => e.id === adminEvent.id)!;
    expect(mine).toBeTruthy();
    expect(rules.isUpcomingEvent(mine)).toBe(true);
    expect(rules.validateTicketQuantity(2, mine).valid).toBe(true);

    const found = await ev.searchEvents({ name: `frontend gig ${stamp}`, venue: 'hall', category: 'Concert', startDate: '2031-03-01', endDate: '2031-03-31', minPrice: 10, maxPrice: 30 });
    expect(found.map((e) => e.id)).toEqual([adminEvent.id]);
    expect(await ev.searchEvents({ name: `frontend gig ${stamp}`, category: 'Sports' })).toEqual([]);

    const { booking, updatedEvent } = await bk.bookEventTickets(mine, 2);
    expect(booking).toMatchObject({ eventId: adminEvent.id, eventName: `Frontend Gig ${stamp} v2`, ticketsCount: 2, totalPrice: 50, status: 'CONFIRMED', eventDate: '2031-03-10', eventTime: '19:00', venue: 'Hall 1' });
    expect(updatedEvent!.availableSeats).toBe(6);
    await expect(bk.bookEventTickets(mine, 999)).rejects.toThrow(/only 6 seats available/i);

    const history = await bk.fetchMyBookings(all);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ id: booking.id, ticketsCount: 2, totalPrice: 50, status: 'CONFIRMED' });
    expect(rules.canCancelBooking(history[0]).allowed).toBe(true);

    await bk.cancelBookingById(booking.id);
    expect((await bk.fetchMyBookings(all))[0].status).toBe('CANCELLED');
    await expect(bk.cancelBookingById(booking.id)).rejects.toThrow(/already cancelled/i);
    expect((await ev.fetchAllEvents()).find((e) => e.id === adminEvent.id)!.availableSeats).toBe(8);
  });
  it('seeded sample events load through the frontend normaliser', async () => {
    const all = await ev.fetchAllEvents();
    expect(all.length).toBeGreaterThanOrEqual(4);
    expect(all.every((e) => e.id && e.eventCode && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && /^\d{2}:\d{2}$/.test(e.time))).toBe(true);
  });
});
