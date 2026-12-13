import { createApp } from './app';
import { config } from './config/env';
import { connectDb, transactionsEnabled } from './config/db';

async function main() {
  await connectDb();
  console.log(`MongoDB connected. Multi-document transactions: ${transactionsEnabled() ? 'ENABLED (replica set)' : 'not available (standalone) - using atomic updates + compensation'}`);
  createApp().listen(config.port, () => console.log(`EventSphere API listening on http://localhost:${config.port}`));
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
