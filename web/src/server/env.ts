import "server-only";
import { z } from "zod";

const base64Key = z
  .string()
  .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64");

const schema = z.object({
  GNO_CHAIN_ID: z.string().min(1),
  GNO_RPC_URL: z.url(),
  GNO_INDEXER_URL: z.url().optional().or(z.literal("")),
  LEASH_REALM_PATH: z.string().startsWith("gno.land/r/"),
  MONGODB_URI: z.string().min(1),
  MONGODB_DB: z.string().min(1),
  AGENT_KEY_ENCRYPTION_KEY: base64Key,
  SESSION_SECRET: base64Key,
  APP_URL: z.url(),
});

export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;

/** Server environment, validated on first use (not at build time). */
export function env(): ServerEnv {
  cached ??= schema.parse(process.env);
  return cached;
}
