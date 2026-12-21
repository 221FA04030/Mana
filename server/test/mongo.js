import { MongoMemoryServer } from 'mongodb-memory-server';

/** One MongoDB for the whole test run; every test file uses its own database in it. */
export default async function setup({ provide }) {
  const mongo = await MongoMemoryServer.create();
  provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
