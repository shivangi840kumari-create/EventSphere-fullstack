import mongoose from 'mongoose';
import { config } from './env';

let txSupported = false;

/** True only when the connected deployment really supports multi-document transactions. */
export const transactionsEnabled = (): boolean => txSupported;

export async function connectDb(uri: string = config.mongoUri): Promise<void> {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  const isReplicaOrSharded = Boolean(hello.setName) || hello.msg === 'isdbgrid';
  if (config.useTransactions === 'true') txSupported = true;
  else if (config.useTransactions === 'false') txSupported = false;
  else txSupported = isReplicaOrSharded;
  if (txSupported && !isReplicaOrSharded) {
    throw new Error('USE_TRANSACTIONS=true but MongoDB is a standalone server (no transaction support).');
  }
  // Make sure unique/compound indexes exist before serving traffic (unique eventCode / email depend on it).
  await mongoose.syncIndexes();
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
