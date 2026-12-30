import { join } from "node:path";
import type { NextConfig } from "next";
import { NETWORKS } from "./lib/networks.ts";

const rpcHosts = Object.values(NETWORKS).map((network) => new URL(network.rpcUrl).origin).join(" ");

// The browser can connect only to this site and to the listed RPC servers.
const policy = (dev: boolean): string => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self' ${rpcHosts}${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const config: NextConfig = {
  // stellar-readback is a link to the folder beside this repo.
  turbopack: { root: join(import.meta.dirname, "..") },
  poweredByHeader: false,
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: policy(process.env.NODE_ENV === "development") },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ],
  }],
};

export default config;
