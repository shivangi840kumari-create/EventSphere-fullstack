import mongoose from 'mongoose';
import { vi } from 'vitest';
import { transactionsEnabled } from '../src/config/db';
import { api, clearDb, makeEvent, makeUser, seatsOf, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

describe('transaction support is detected honestly and used only when real', () => {
  it('transactionsEnabled() matches what the connected MongoDB deployment actually supports', async () => {
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    const supported = Boolean(hello.setName) || hello.msg === 'isdbgrid';
    expect(transactionsEnabled()).toBe(supported);
    console.log(`[mode] ${supported ? 'replica set -> transactions + atomic updates' : 'standalone -> atomic updates + compensation'}`);
  });

  it('book / cancel open a session+transaction iff the deployment supports them', async () => {
    const u = await makeUser();
    const ev = await makeEvent();
    const spy = vi.spyOn(mongoose, 'startSession');
    const b = await api().post(`/api/events/${ev._id}/book`).set(u.auth).send({ tickets: 2 });
    expect(b.status).toBe(201);
    await api().post(`/api/bookings/${b.body.booking.id}/cancel`).set(u.auth);
    const expectedCalls = transactionsEnabled() ? 2 : 0;
    expect(spy).toHaveBeenCalledTimes(expectedCalls);
    spy.mockRestore();
    expect(await seatsOf(ev._id)).toBe(10);
  });
});
