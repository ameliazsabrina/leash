// OpenNext bundles .env, .env.local and .env.production[.local] into the Worker it uploads.
// Refuse to deploy while any of them exists so local secrets never ship. CI has none.
import { existsSync } from "node:fs";

const files = [".env", ".env.local", ".env.production", ".env.production.local", "../.env", "../.env.local"];
const found = files.filter((f) => existsSync(f));
if (found.length > 0) {
  console.error(`cf-guard: refusing to deploy; OpenNext would bundle ${found.join(", ")} into the Worker.`);
  console.error("Deploy from CI, or move those files aside first. Worker secrets come from `wrangler secret put`.");
  process.exit(1);
}
