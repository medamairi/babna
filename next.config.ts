import type { NextConfig } from "next";

// Cache Components and Partial Prefetching (on by default in the Next 16 template) are turned
// off for now: the invitation renderer is cached at the Cloudflare edge instead, and the
// OpenNext Cloudflare adapter is the deployment target. Revisit once OpenNext supports them.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      // Tailwind runs on the global stylesheet only, so `*.module.css` files stay CSS Modules
      // (the invitation openings use them for scoped, per-opening styles).
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (R2, env) locally. No-op in production builds.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
