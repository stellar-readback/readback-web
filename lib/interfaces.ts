// Contract interfaces for the label editor, loaded on demand so the Check page does not bundle them.

/** The key is the Wasm hash. The value is the list of base64 interface entries. */
export type Interfaces = Record<string, string[]>;

let cached: Promise<Interfaces> | null = null;

/** Loads `data/interfaces.json` dynamically so Next.js splits it out of the Check page bundle. */
export function loadInterfaces(): Promise<Interfaces> {
  cached ??= import("../data/interfaces.json", { with: { type: "json" } }).then((mod) => mod.default as Interfaces);
  return cached;
}
