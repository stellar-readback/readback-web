import { lstatSync } from "node:fs";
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

// On a computer and in CI, stellar-readback is a link to the folder beside this repo.
// On a host, scripts/host-install.sh installs it as a copy, and the build stays in this folder.
const here = import.meta.dirname;
const coreIsLink = lstatSync(join(here, "node_modules/stellar-readback")).isSymbolicLink();

const config: NextConfig = {
  turbopack: { root: coreIsLink ? join(here, "..") : here },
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
