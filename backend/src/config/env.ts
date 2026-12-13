import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const isProd = process.env.NODE_ENV === 'production';

function required(name: string, devDefault: string): string {
  const value = process.env[name];
  if (value && value.trim()) return value.trim();
  if (isProd) throw new Error(`Missing required environment variable ${name}`);
  return devDefault;
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 8080,
  mongoUri: process.env.MONGODB_URI?.trim() || process.env.MONGO_URI?.trim() || required('MONGODB_URI', 'mongodb://127.0.0.1:27017/eventsphere'),
  jwtSecret: required('JWT_SECRET', 'dev-only-insecure-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  /** IANA timezone in which event `date` + `time` are entered/displayed. Stored as UTC instants. */
  eventTimezone: process.env.EVENT_TIMEZONE || 'Asia/Kolkata',
  corsOrigins: (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** auto = use transactions only when the server is a replica set / mongos. */
  useTransactions: (process.env.USE_TRANSACTIONS || 'auto').toLowerCase() as 'auto' | 'true' | 'false',
};
