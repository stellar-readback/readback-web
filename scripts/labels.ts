// Copies the bundle of readback-labels into this repo. Run `npm run bundle` in readback-labels first.
import { copyFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
copyFileSync(join(root, "..", "readback-labels", "dist", "bundle.json"), join(root, "data", "labels.json"));
console.log("data/labels.json is updated.");
