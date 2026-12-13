import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { signToken } from '../middleware/auth';
import { User } from '../models/User';
import { badRequest, conflict, unauthorized } from '../utils/errors';
import { pick } from '../utils/validation';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Valid hash of a random string, used so that unknown-email logins take as long as wrong-password ones.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

export async function register(body: Record<string, unknown>) {
  const name = pick(body, 'fullName', 'name');
  const email = body.email;
  const password = body.password;
  if (typeof name !== 'string' || name.trim().length < 2) throw badRequest('Name must be at least 2 characters');
  if (name.trim().length > 100) throw badRequest('Name must be at most 100 characters');
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) throw badRequest('A valid email address is required');
  if (typeof password !== 'string' || password.length < 6) throw badRequest('Password must be at least 6 characters');
  if (Buffer.byteLength(password, 'utf8') > 72) throw badRequest('Password must be at most 72 bytes');

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) throw conflict('Email is already registered');

  // Role is NEVER taken from the request: public registration always creates a USER.
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, config.bcryptRounds),
    role: 'USER',
  });
  return { user, token: signToken(user) };
}

export async function login(body: Record<string, unknown>) {
  const { email, password } = body;
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    throw badRequest('Email and password are required');
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Invalid email or password');
  return { user, token: signToken(user) };
}
