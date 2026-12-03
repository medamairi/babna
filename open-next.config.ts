import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered pages (home, catalogue, pricing) from Workers static assets. Without an
// incremental cache they were rendered again on every request and hit the free plan's CPU
// limit ("Worker exceeded resource limits", 503). Read-only: fine because no page revalidates.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
