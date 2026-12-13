import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache binding yet: every page that reads Mongo or the chain is dynamic.
// Add an R2 incremental cache here if ISR or "use cache" pages start to need persistence.
export default defineCloudflareConfig();
