import "server-only";
import { MongoClient, type Db } from "mongodb";
import { env } from "@/server/env";

// Reuse one client across hot reloads in dev and across invocations in prod.
const globalForMongo = globalThis as unknown as { leashMongo?: Promise<MongoClient> };

export async function db(): Promise<Db> {
  const { MONGODB_URI, MONGODB_DB } = env();
  globalForMongo.leashMongo ??= new MongoClient(MONGODB_URI).connect();
  const client = await globalForMongo.leashMongo;
  return client.db(MONGODB_DB);
}
