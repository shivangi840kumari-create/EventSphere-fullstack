/* Creates an ADMIN account (public registration can only create USERs) and a few sample events. */
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { connectDb, disconnectDb } from '../config/db';
import { Event } from '../models/Event';
import { User } from '../models/User';
import { parseLocalDateTime } from '../utils/time';
import { DateTime } from 'luxon';

async function main() {
  await connectDb();
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@eventsphere.test').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.SEED_ADMIN_NAME || 'EventSphere Admin';
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  await User.updateOne({ email }, { $set: { name, role: 'ADMIN', passwordHash }, $setOnInsert: { email } }, { upsert: true });
  console.log(`Admin ready: ${email}`);

  const day = (n: number) => DateTime.now().setZone(config.eventTimezone).plus({ days: n }).toFormat('yyyy-MM-dd');
  const samples = [
    ['EVT-CON-001', 'Neon Nights Live', 'Concert', 'Arena Hall, Mumbai', 14, '19:30', 1499, 200, true],
    ['EVT-CNF-001', 'DevSummit 2027', 'Conference', 'Convention Centre, Bengaluru', 30, '09:30', 4999, 150, true],
    ['EVT-SPT-001', 'City Derby Football Final', 'Sports', 'National Stadium, Delhi', 7, '17:00', 799, 500, false],
    ['EVT-THR-001', 'The Last Act', 'Theatre', 'Grand Playhouse, Kolkata', 21, '20:00', 999, 120, false],
  ] as const;
  for (const [eventCode, name, category, venue, d, time, price, seats, featured] of samples) {
    const dateTime = parseLocalDateTime(day(d), time)!;
    await Event.updateOne(
      { eventCode },
      { $setOnInsert: { eventCode, name, category, venue, dateTime, price, totalSeats: seats, availableSeats: seats, featured, description: `${name} at ${venue}.` } },
      { upsert: true, collation: { locale: 'en', strength: 2 } }
    );
  }
  console.log('Sample events ready.');
  await disconnectDb();
}
main().catch((e) => { console.error(e); process.exit(1); });
