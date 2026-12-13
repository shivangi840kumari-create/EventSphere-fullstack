import { Event } from '../src/models/Event';
import { api, clearDb, eventPayload, hoursFromNow, makeEvent, makeUser, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

describe('Admin authorization', () => {
  it('USER gets 403 on create / update / delete / add-seats', async () => {
    const { auth } = await makeUser('USER');
    const ev = await makeEvent();
    expect((await api().post('/api/events').set(auth).send(eventPayload())).status).toBe(403);
    expect((await api().put(`/api/events/${ev._id}`).set(auth).send({ name: 'x' })).status).toBe(403);
    expect((await api().delete(`/api/events/${ev._id}`).set(auth)).status).toBe(403);
    expect((await api().post(`/api/events/${ev._id}/add-seats`).set(auth).send({ seats: 5 })).status).toBe(403);
    expect(await Event.countDocuments()).toBe(1);
    expect((await Event.findById(ev._id))!.availableSeats).toBe(10);
  });
  it('no token gets 401 on every admin endpoint', async () => {
    const ev = await makeEvent();
    expect((await api().post('/api/events').send(eventPayload())).status).toBe(401);
    expect((await api().put(`/api/events/${ev._id}`).send({})).status).toBe(401);
    expect((await api().delete(`/api/events/${ev._id}`)).status).toBe(401);
    expect((await api().post(`/api/events/${ev._id}/add-seats`).send({ seats: 1 })).status).toBe(401);
  });
});

describe('POST /api/events (create)', () => {
  it('admin creates an event in the shape the frontend expects (201)', async () => {
    const { auth } = await makeUser('ADMIN');
    const payload = eventPayload();
    const res = await api().post('/api/events').set(auth).send(payload);
    expect(res.status).toBe(201);
    const d = res.body.data;
    expect(d).toMatchObject({
      eventCode: payload.eventCode,
      name: payload.name,
      venue: payload.venue,
      category: 'Conference',
      date: payload.date,
      time: '18:30',
      price: 250,
      availableSeats: 40,
      totalSeats: 40,
    });
    expect(d.id).toEqual(expect.any(String));
    const stored = await Event.findById(d.id);
    // 18:30 Asia/Kolkata == 13:00 UTC (consistent timezone strategy)
    expect(stored!.dateTime.toISOString().slice(11, 16)).toBe('13:00');
  });

  it('normalises category case-insensitively ("concert" -> "Concert")', async () => {
    const { auth } = await makeUser('ADMIN');
    const res = await api().post('/api/events').set(auth).send(eventPayload({ category: 'concert' }));
    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('Concert');
  });

  it('accepts an ISO dateTime with offset instead of date+time', async () => {
    const { auth } = await makeUser('ADMIN');
    const { date: _d, time: _t, ...rest } = eventPayload();
    const res = await api().post('/api/events').set(auth).send({ ...rest, dateTime: '2099-01-01T10:00:00Z' });
    expect(res.status).toBe(201);
    expect(res.body.data.dateTime).toBe('2099-01-01T10:00:00.000Z');
    expect(res.body.data.time).toBe('15:30');
  });

  it.each([
    ['missing eventCode', { eventCode: undefined }],
    ['blank name', { name: '  ' }],
    ['invalid category', { category: 'Circus' }],
    ['negative price', { price: -1 }],
    ['string price', { price: '10' }],
    ['decimal seats', { availableSeats: 2.5 }],
    ['negative seats', { availableSeats: -1 }],
    ['bad date', { date: '2030-13-45' }],
    ['bad time', { time: '25:99' }],
    ['missing date', { date: undefined }],
    ['dateTime without offset', { date: undefined, time: undefined, dateTime: '2030-01-01T10:00:00' }],
  ])('400 for %s', async (_n, patch) => {
    const { auth } = await makeUser('ADMIN');
    const res = await api().post('/api/events').set(auth).send(eventPayload(patch));
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await Event.countDocuments()).toBe(0);
  });

  it('409 for a duplicate event code, also when only the case differs', async () => {
    const { auth } = await makeUser('ADMIN');
    const first = eventPayload({ eventCode: 'DUP-1' });
    expect((await api().post('/api/events').set(auth).send(first)).status).toBe(201);
    const res = await api().post('/api/events').set(auth).send(eventPayload({ eventCode: 'DUP-1' }));
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
    expect((await api().post('/api/events').set(auth).send(eventPayload({ eventCode: 'dup-1' }))).status).toBe(409);
    expect(await Event.countDocuments()).toBe(1);
  });

  it('the unique index itself rejects duplicates (DB-level, not just app-level)', async () => {
    await Event.syncIndexes();
    await makeEvent({ eventCode: 'DB-UNIQ' });
    await expect(makeEvent({ eventCode: 'DB-UNIQ' })).rejects.toMatchObject({ code: 11000 });
    const idx = await Event.collection.indexes();
    expect(idx.find((i) => i.key.eventCode === 1)).toMatchObject({ unique: true });
  });

  it('concurrent creates with the same code: exactly one 201, rest 409 (race -> E11000 mapped to 409)', async () => {
    const { auth } = await makeUser('ADMIN');
    const results = await Promise.all(
      Array.from({ length: 8 }, () => api().post('/api/events').set(auth).send(eventPayload({ eventCode: 'RACE-1' })))
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    expect(results.some((r) => r.status === 500)).toBe(false);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('PUT /api/events/:id (update)', () => {
  it('admin updates event details (200)', async () => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent();
    const res = await api()
      .put(`/api/events/${ev._id}`)
      .set(auth)
      .send({ ...eventPayload({ eventCode: ev.eventCode }), name: 'Renamed', price: 500, availableSeats: 25 });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Renamed', price: 500, availableSeats: 25, totalSeats: 25 });
  });
  it('supports partial updates', async () => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent();
    const res = await api().put(`/api/events/${ev._id}`).set(auth).send({ venue: 'New Venue' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ venue: 'New Venue', name: 'Test Event', availableSeats: 10 });
  });
  it('can keep its own event code (no false duplicate)', async () => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent({ eventCode: 'KEEP-1' });
    expect((await api().put(`/api/events/${ev._id}`).set(auth).send({ eventCode: 'KEEP-1', name: 'n' })).status).toBe(200);
  });
  it("409 when changing the code to another event's code; data unchanged", async () => {
    const { auth } = await makeUser('ADMIN');
    await makeEvent({ eventCode: 'TAKEN' });
    const ev = await makeEvent({ eventCode: 'MINE' });
    const res = await api().put(`/api/events/${ev._id}`).set(auth).send({ eventCode: 'taken' });
    expect(res.status).toBe(409);
    expect((await Event.findById(ev._id))!.eventCode).toBe('MINE');
  });
  it('404 for unknown id, 400 for malformed id, 400 for invalid data', async () => {
    const { auth } = await makeUser('ADMIN');
    expect((await api().put('/api/events/64b7f0f0f0f0f0f0f0f0f0f0').set(auth).send({ name: 'x' })).status).toBe(404);
    expect((await api().put('/api/events/not-an-id').set(auth).send({ name: 'x' })).status).toBe(400);
    const ev = await makeEvent();
    expect((await api().put(`/api/events/${ev._id}`).set(auth).send({ price: -5 })).status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  it('admin deletes an event', async () => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent();
    expect((await api().delete(`/api/events/${ev._id}`).set(auth)).status).toBe(200);
    expect(await Event.countDocuments()).toBe(0);
    expect((await api().delete(`/api/events/${ev._id}`).set(auth)).status).toBe(404);
  });
  it('409 when the event has bookings (keeps booking history intact)', async () => {
    const { auth } = await makeUser('ADMIN');
    const u = await makeUser();
    const ev = await makeEvent();
    await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 1 });
    const res = await api().delete(`/api/events/${ev._id}`).set(auth);
    expect(res.status).toBe(409);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('admin adds seats; updated event returned', async () => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent();
    const res = await api().post(`/api/events/${ev._id}/add-seats`).set(auth).send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ availableSeats: 60, totalSeats: 60 });
  });
  it.each([[0], [-5], [2.5], ['5'], [null], [undefined], [Number.NaN]])('rejects seats=%p (400) without modifying the DB', async (seats) => {
    const { auth } = await makeUser('ADMIN');
    const ev = await makeEvent();
    const res = await api().post(`/api/events/${ev._id}/add-seats`).set(auth).send({ seats });
    expect(res.status).toBe(400);
    const after = (await Event.findById(ev._id))!;
    expect([after.availableSeats, after.totalSeats]).toEqual([10, 10]);
  });
  it('404 for unknown event', async () => {
    const { auth } = await makeUser('ADMIN');
    expect((await api().post('/api/events/64b7f0f0f0f0f0f0f0f0f0f0/add-seats').set(auth).send({ seats: 1 })).status).toBe(404);
  });
});

describe('GET /api/events and /api/events/:id', () => {
  it('lists only upcoming events, soonest first', async () => {
    const { auth } = await makeUser();
    await makeEvent({ name: 'Past', dateTime: hoursFromNow(-5) });
    await makeEvent({ name: 'Later', dateTime: hoursFromNow(48) });
    await makeEvent({ name: 'Sooner', dateTime: hoursFromNow(2) });
    const res = await api().get('/api/events').set(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.map((e: any) => e.name)).toEqual(['Sooner', 'Later']);
  });
  it('gets one event by id; 404 / 400 otherwise', async () => {
    const { auth } = await makeUser();
    const ev = await makeEvent();
    expect((await api().get(`/api/events/${ev._id}`).set(auth)).body.data.id).toBe(String(ev._id));
    expect((await api().get('/api/events/64b7f0f0f0f0f0f0f0f0f0f0').set(auth)).status).toBe(404);
    expect((await api().get('/api/events/zzz').set(auth)).status).toBe(400);
  });
});

describe('GET /api/events/search', () => {
  let auth: Record<string, string>;
  beforeEach(async () => {
    auth = (await makeUser()).auth;
    await makeEvent({ eventCode: 'S1', name: 'Rock Fest', venue: 'Main Arena', category: 'Concert', price: 50, dateTime: hoursFromNow(24 * 5) });
    await makeEvent({ eventCode: 'S2', name: 'Tech Summit', venue: 'Expo Centre', category: 'Conference', price: 300, dateTime: hoursFromNow(24 * 15) });
    await makeEvent({ eventCode: 'S3', name: 'Cup Final', venue: 'Main Stadium', category: 'Sports', price: 120, dateTime: hoursFromNow(24 * 25) });
    await makeEvent({ eventCode: 'S4', name: 'Hamlet', venue: 'Old Theatre', category: 'Theatre', price: 80, dateTime: hoursFromNow(24 * 35) });
    await makeEvent({ eventCode: 'S5', name: 'Rock Past', venue: 'Main Arena', category: 'Concert', price: 50, dateTime: hoursFromNow(-24) });
  });
  const codes = async (qs: string) => {
    const res = await api().get(`/api/events/search?${qs}`).set(auth);
    expect(res.status).toBe(200);
    return res.body.data.map((e: any) => e.eventCode).sort();
  };
  const day = (n: number) => hoursFromNow(24 * n).toISOString().slice(0, 10);

  it('by name (partial, case-insensitive)', async () => expect(await codes('name=rock')).toEqual(['S1']));
  it('by venue (partial, case-insensitive)', async () => expect(await codes('venue=main')).toEqual(['S1', 'S3']));
  it('by category (case-insensitive)', async () => {
    expect(await codes('category=Conference')).toEqual(['S2']);
    expect(await codes('category=sports')).toEqual(['S3']);
  });
  it('by date range (inclusive)', async () => {
    expect(await codes(`startDate=${day(10)}&endDate=${day(30)}`)).toEqual(['S2', 'S3']);
    expect(await codes(`startDate=${day(30)}`)).toEqual(['S4']);
    expect(await codes(`endDate=${day(6)}`)).toEqual(['S1']);
  });
  it('by price range', async () => {
    expect(await codes('minPrice=100&maxPrice=300')).toEqual(['S2', 'S3']);
    expect(await codes('minPrice=100')).toEqual(['S2', 'S3']);
    expect(await codes('maxPrice=80')).toEqual(['S1', 'S4']);
    expect(await codes('minPrice=0&maxPrice=0')).toEqual([]);
  });
  it('combines multiple filters (AND)', async () => {
    expect(await codes('venue=main&maxPrice=100')).toEqual(['S1']);
    expect(await codes(`category=Sports&venue=stadium&minPrice=100&maxPrice=200&startDate=${day(20)}&endDate=${day(30)}`)).toEqual(['S3']);
    expect(await codes('category=Concert&minPrice=500')).toEqual([]);
  });
  it('no filters = all upcoming; excludes past events', async () => {
    expect(await codes('')).toEqual(['S1', 'S2', 'S3', 'S4']);
  });
  it('treats user input as text, not as a regex', async () => {
    expect(await codes('name=.*')).toEqual([]);
  });
  it.each(['minPrice=abc', 'maxPrice=-1', 'minPrice=10&maxPrice=5', 'startDate=2030-99-99', 'category=Circus', 'startDate=2030-02-01&endDate=2030-01-01'])(
    '400 for invalid filter %s',
    async (qs) => {
      expect((await api().get(`/api/events/search?${qs}`).set(auth)).status).toBe(400);
    }
  );
  it('requires authentication', async () => expect((await api().get('/api/events/search?name=x')).status).toBe(401));
});
