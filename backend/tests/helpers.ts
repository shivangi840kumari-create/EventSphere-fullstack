import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/config/db';
import { signToken } from '../src/middleware/auth';
import { Booking } from '../src/models/Booking';
import { Event } from '../src/models/Event';
import { User } from '../src/models/User';

export const app = createApp();
export const api = () => request(app);

export async function setupDb() {
  await connectDb(process.env.MONGO_URI);
}
export async function teardownDb() {
  await disconnectDb();
}
export async function clearDb() {
  await Promise.all([User.deleteMany({}), Event.deleteMany({}), Booking.deleteMany({})]);
}

export async function makeUser(role: 'USER' | 'ADMIN' = 'USER', email?: string) {
  const user = await User.create({
    name: `${role} Tester`,
    email: email ?? `${role.toLowerCase()}-${new mongoose.Types.ObjectId()}@example.com`,
    passwordHash: await bcrypt.hash('secret123', 4),
    role,
  });
  return { user, token: signToken(user), auth: { Authorization: `Bearer ${signToken(user)}` } };
}

let counter = 0;
export async function makeEvent(over: Record<string, unknown> = {}) {
  counter += 1;
  return Event.create({
    eventCode: `EVT-${Date.now()}-${counter}`,
    name: 'Test Event',
    description: 'desc',
    venue: 'Test Venue',
    category: 'Concert',
    dateTime: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    price: 100,
    totalSeats: 10,
    availableSeats: 10,
    ...over,
  });
}

export const seatsOf = async (id: unknown) => (await Event.findById(id))!.availableSeats;
export const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600 * 1000);

export function eventPayload(over: Record<string, unknown> = {}) {
  counter += 1;
  const d = new Date(Date.now() + 10 * 24 * 3600 * 1000);
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
  return {
    eventCode: `API-${Date.now()}-${counter}`,
    name: 'Payload Event',
    description: 'A test event',
    venue: 'Payload Venue',
    category: 'Conference',
    date,
    time: '18:30',
    price: 250,
    availableSeats: 40,
    ...over,
  };
}
