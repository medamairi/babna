import type { NextConfig } from "next";
import { PROOF_MAX_BYTES } from "./src/lib/payments/proof";

// Cache Components and Partial Prefetching (on by default in the Next 16 template) are turned
// off for now: the invitation renderer is cached at the Cloudflare edge instead, and the
// OpenNext Cloudflare adapter is the deployment target. Revisit once OpenNext supports them.
const PRODUCTION_HOST = "babna.tn";

const nextConfig: NextConfig = {
  turbopack: {
    // pdf-lib only runs in the browser (cards/draw.ts); on the server it is a stub so the Worker stays small.
    resolveAlias: {
      "pdf-lib": { browser: "./node_modules/pdf-lib/es/index.js", default: "./src/lib/cards/pdf-lib-server.ts" },
      // Same for the WebP encoder that Safari needs for the host's photos (PhotoField.tsx).
      "@jsquash/webp/encode.js": {
        browser: "./node_modules/@jsquash/webp/encode.js",
        default: "./src/lib/invitations/webp-encoder-server.ts",
      },
    },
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
  experimental: {
    // Payment proofs go through a Server Action, and Next refuses bodies over 1 MB by default: the limit
    // follows the one shown to the customer, with room for the other form fields.
    serverActions: { bodySizeLimit: PROOF_MAX_BYTES + 256 * 1024 },
  },
  // Only babna.tn is indexed: staging (workers.dev) and any other host send noindex.
  // Invitation pages are noindex everywhere: their own metadata, and a header from proxy.ts.
  // robots.txt must not block any of them: a search engine has to open a page to read its noindex.
  headers() {
    return [
      {
        source: "/:path*",
        missing: [{ type: "host", value: PRODUCTION_HOST }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      // Calendar files hold the names, dates and places of an event.
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/i/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  // www.babna.tn is an alias: one address for links, sign-in cookies and search engines.
  redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: `www.${PRODUCTION_HOST}` }],
        destination: `https://${PRODUCTION_HOST}/:path*`,
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (R2, env) locally. No-op in production builds.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
