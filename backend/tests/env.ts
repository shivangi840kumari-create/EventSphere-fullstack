import dotenv from 'dotenv';
dotenv.config({ quiet: true });

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.TEST_MONGO_URI || process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/eventsphere_test';
process.env.JWT_SECRET = 'test-secret';
process.env.BCRYPT_ROUNDS = '4';
process.env.EVENT_TIMEZONE = 'Asia/Kolkata';
