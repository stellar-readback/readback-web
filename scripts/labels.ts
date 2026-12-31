// Splits the bundle of readback-labels into data/labels.json (without contract interfaces)
// and data/interfaces.json (contract interfaces loaded lazily by the label editor).
// Run `npm run bundle` in readback-labels first.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface BundleEntry {
  descriptor: unknown;
  review: unknown;
  spec: string[];
}
interface Bundle {
  version: number;
  labels: Record<string, BundleEntry>;
  phrases: unknown;
  tokens: unknown;
}

const root = join(import.meta.dirname, "..");
const bundlePath = join(root, "..", "readback-labels", "dist", "bundle.json");
const bundle = JSON.parse(readFileSync(bundlePath, "utf8")) as Bundle;

const labels: Record<string, { descriptor: unknown; review: unknown }> = {};
const interfaces: Record<string, string[]> = {};
for (const [hash, { descriptor, review, spec }] of Object.entries(bundle.labels)) {
  labels[hash] = { descriptor, review };
  interfaces[hash] = spec;
}

writeFileSync(
  join(root, "data", "labels.json"),
  `${JSON.stringify({ version: bundle.version, labels, phrases: bundle.phrases, tokens: bundle.tokens })}\n`,
);
writeFileSync(join(root, "data", "interfaces.json"), `${JSON.stringify(interfaces)}\n`);
console.log(`data/labels.json and data/interfaces.json are updated (${Object.keys(labels).length} contracts).`);
