import jwt from 'jsonwebtoken';
import { User } from '../src/models/User';
import { api, clearDb, makeUser, setupDb, teardownDb } from './helpers';

beforeAll(setupDb);
afterAll(teardownDb);
beforeEach(clearDb);

const valid = { fullName: 'Asha Rao', email: 'Asha@Example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('registers a user (201), returns token + user, never a password hash, role USER', async () => {
    const res = await api().post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ fullName: 'Asha Rao', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('hashes the password with bcrypt (not stored in plain text)', async () => {
    await api().post('/api/auth/register').send(valid);
    const u = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(u!.passwordHash).not.toBe(valid.password);
    expect(u!.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('accepts `name` as an alias of `fullName`', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Bob Roy', email: 'bob@example.com', password: 'secret123' });
    expect(res.status).toBe(201);
  });

  it('rejects duplicate email (409), case-insensitively', async () => {
    await api().post('/api/auth/register').send(valid);
    const res = await api().post('/api/auth/register').send({ ...valid, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, message: expect.stringMatching(/already registered/i) });
    expect(await User.countDocuments()).toBe(1);
  });

  it('enforces email uniqueness at the database level too', async () => {
    await makeUser('USER', 'dup@example.com');
    await expect(makeUser('USER', 'dup@example.com')).rejects.toMatchObject({ code: 11000 });
  });

  it('cannot self-assign ADMIN via the role field', async () => {
    const res = await api().post('/api/auth/register').send({ ...valid, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it.each([
    ['short name', { fullName: 'A' }],
    ['bad email', { email: 'nope' }],
    ['short password', { password: '123' }],
    ['missing password', { password: undefined }],
    ['non-string password', { password: 123456 }],
  ])('rejects invalid input: %s (400)', async (_n, patch) => {
    const res = await api().post('/api/auth/register').send({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await api().post('/api/auth/register').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await api().post('/api/auth/register').send(valid);
  });

  it('logs in with valid credentials and returns a verifiable JWT', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'asha@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    const payload = jwt.verify(res.body.token, 'test-secret') as jwt.JwtPayload;
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe('USER');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('is case-insensitive on email', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ASHA@EXAMPLE.COM', password: 'secret123' });
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password (401)', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('rejects an unknown email with the same 401 message (no user enumeration)', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  it('rejects missing fields (400)', async () => {
    expect((await api().post('/api/auth/login').send({ email: 'asha@example.com' })).status).toBe(400);
    expect((await api().post('/api/auth/login').send({})).status).toBe(400);
  });
});

describe('JWT authentication middleware', () => {
  it('401 without a token', async () => {
    const res = await api().get('/api/events');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
  it('401 with a garbage token', async () => {
    expect((await api().get('/api/events').set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
  });
  it('401 with a non-Bearer scheme', async () => {
    const { token } = await makeUser();
    expect((await api().get('/api/events').set('Authorization', `Token ${token}`)).status).toBe(401);
  });
  it('401 with a token signed by another secret', async () => {
    const { user } = await makeUser();
    const forged = jwt.sign({ role: 'ADMIN' }, 'other-secret', { subject: String(user._id) });
    expect((await api().get('/api/events').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });
  it('401 with an expired token', async () => {
    const { user } = await makeUser();
    const expired = jwt.sign({ role: 'USER' }, 'test-secret', { subject: String(user._id), expiresIn: -10 });
    const res = await api().get('/api/events').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired|invalid/i);
  });
  it('401 when the token belongs to a deleted user', async () => {
    const { user, auth } = await makeUser();
    await User.deleteOne({ _id: user._id });
    expect((await api().get('/api/events').set(auth)).status).toBe(401);
  });
  it('role comes from the database, not the token claim (a USER token claiming ADMIN gets 403)', async () => {
    const { user } = await makeUser('USER');
    const lying = jwt.sign({ role: 'ADMIN' }, 'test-secret', { subject: String(user._id) });
    const res = await api().post('/api/events').set('Authorization', `Bearer ${lying}`).send({});
    expect(res.status).toBe(403);
  });
  it('accepts a valid token (200)', async () => {
    const { auth } = await makeUser();
    expect((await api().get('/api/events').set(auth)).status).toBe(200);
  });
  it('unknown routes return a JSON 404', async () => {
    const res = await api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
