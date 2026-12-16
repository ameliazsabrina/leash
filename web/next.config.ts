import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Off for Cloudflare Workers: OpenNext 1.21 hangs on Cache Components pages (D-022, DEPLOY.md).
  cacheComponents: false,
  async headers() {
    const noFrame = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
    ];
    return ["/oauth/:path*", "/sign-in", "/dashboard", "/agents/:path*", "/vault/:path*"].map((source) => ({ source, headers: noFrame }));
  },
  partialPrefetching: false,
  turbopack: {
    // The MCP SDK picks its JSON Schema validator by export condition. Turbopack takes the
    // "node" one (Ajv), which generates code with `new Function` and fails at load on
    // Cloudflare Workers. Use the SDK's workerd shim (@cfworker/json-schema) everywhere,
    // so dev, tests and the deployed Worker validate the same way.
    resolveAlias: {
      "@modelcontextprotocol/server/_shims": "./node_modules/@modelcontextprotocol/server/dist/shimsWorkerd.mjs",
      // The gno client calls the chain through cross-fetch, whose Node build (node-fetch)
      // crashes in the Workers node:http layer: "Cannot read properties of null (reading 'has')".
      "cross-fetch": "./src/lib/native-fetch.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
