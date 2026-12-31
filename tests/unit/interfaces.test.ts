// WEB-22 (O5): contract interfaces are loaded only by the label editor, not by the Check page
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as xdr from "@stellar/stellar-sdk/xdr";
import { describe, expect, it } from "vitest";
import { EXAMPLES } from "../../lib/examples.ts";
import { readExample } from "../../lib/reader.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const CHECK_PAGE_FILES = [
  "app/page.tsx",
  "components/Checker.tsx",
  "components/Result.tsx",
  "lib/reader.ts",
  "lib/labels.ts",
  "lib/examples.ts",
];

describe("the contract interfaces", () => {
  it("the Check page does not load them", () => {
    for (const file of CHECK_PAGE_FILES) {
      const source = readFileSync(join(ROOT, file), "utf8");
      expect(source, `${file} must not import data/interfaces.json`).not.toMatch(/data\/interfaces(?:\.json)?/);
      expect(source, `${file} must not import lib/interfaces`).not.toMatch(/(?:lib|\.)\/interfaces(?:\.ts)?/);
    }
    const labelsData = JSON.parse(readFileSync(join(ROOT, "data/labels.json"), "utf8")) as {
      labels: Record<string, Record<string, unknown>>;
    };
    expect(Object.keys(labelsData.labels).length).toBeGreaterThan(0);
    for (const [hash, entry] of Object.entries(labelsData.labels)) {
      expect(Object.hasOwn(entry, "spec"), `data/labels.json entry ${hash} must not include spec`).toBe(false);
    }
  });

  it("the three examples work with no network", async () => {
    const examplesData = JSON.parse(readFileSync(join(ROOT, "data/examples.json"), "utf8")) as {
      contracts: Record<string, { asset?: string; wasmHash?: string; spec?: string[] }>;
    };
    for (const [id, info] of Object.entries(examplesData.contracts)) {
      if (info.wasmHash !== undefined) {
        expect(Array.isArray(info.spec) && info.spec.length > 0, `data/examples.json contract ${id} must embed its own spec`).toBe(true);
      }
    }

    const before = globalThis.fetch;
    let requests = 0;
    globalThis.fetch = () => {
      requests++;
      return Promise.reject(new Error("no network in example test"));
    };
    try {
      expect(EXAMPLES.map((example) => example.id)).toEqual(["transfer", "swap", "unknown"]);
      for (const example of EXAMPLES) {
        const outcome = await readExample(example);
        expect(outcome.ok, example.id).toBe(true);
        if (!outcome.ok) throw new Error(outcome.problem);
        const described = outcome.reading.transaction?.operations.map(({ invocation }) => invocation?.described);
        expect(described, example.id).toEqual([example.id !== "unknown"]);
      }
      expect(requests).toBe(0);
    } finally {
      globalThis.fetch = before;
    }
  });

  it("the label editor loads them", async () => {
    const mod = await import("../../lib/interfaces.ts") as {
      loadInterfaces?: () => Promise<Record<string, string[]>>;
    };
    expect(typeof mod.loadInterfaces).toBe("function");
    if (typeof mod.loadInterfaces !== "function") return;

    const interfaces = await mod.loadInterfaces();
    const labelsData = JSON.parse(readFileSync(join(ROOT, "data/labels.json"), "utf8")) as {
      labels: Record<string, unknown>;
    };
    const hashes = Object.keys(labelsData.labels).sort();
    expect(Object.keys(interfaces).sort()).toEqual(hashes);
    for (const hash of hashes) {
      const entries = interfaces[hash];
      expect(Array.isArray(entries) && entries.length > 0, `interfaces[${hash}] must be a non-empty array`).toBe(true);
      for (const entry of entries ?? []) {
        expect(typeof entry).toBe("string");
        expect(() => xdr.ScSpecEntry.fromXdr(entry, "base64")).not.toThrow();
      }
    }
  });
});
