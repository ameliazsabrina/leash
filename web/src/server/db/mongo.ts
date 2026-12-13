import "server-only";
import { MongoClient, type Db } from "mongodb";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/server/env";

// Workers can't reuse a socket opened by another request, so there we keep one
// client per request, keyed on that request's ExecutionContext. In Node (next dev,
// next start, tsx scripts) one client per process is fine.
const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

const perRequest = new WeakMap<object, Promise<MongoClient>>();
const globalForMongo = globalThis as unknown as { leashMongo?: Promise<MongoClient> };

function connect(uri: string, workers: boolean): Promise<MongoClient> {
  const client = workers
    ? new MongoClient(uri, { maxPoolSize: 1, minPoolSize: 0, serverSelectionTimeoutMS: 10_000 })
    : new MongoClient(uri);
  return client.connect();
}

export async function db(): Promise<Db> {
  const { MONGODB_URI, MONGODB_DB } = env();
  let client: Promise<MongoClient>;
  if (onWorkers) {
    const { ctx } = getCloudflareContext();
    client = perRequest.get(ctx) ?? connect(MONGODB_URI, true);
    perRequest.set(ctx, client);
  } else {
    globalForMongo.leashMongo ??= connect(MONGODB_URI, false);
    client = globalForMongo.leashMongo;
  }
  return (await client).db(MONGODB_DB);
}
