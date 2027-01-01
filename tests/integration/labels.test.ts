// The label data and the examples of this repo with readback-core
import { existsSync, readFileSync } from "node:fs";
import { StrKey } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { addr, envelope, i128, invokeOp, sha256, USDC_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { EXAMPLES } from "../../lib/examples.ts";
import { LABELS } from "../../lib/labels.ts";
import { LOCALES, MESSAGES } from "../../lib/messages.ts";
import { readExample, readText } from "../../lib/reader.ts";

const ACCOUNT = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("account"), "hex"));
const BUNDLE = new URL("../../../readback-labels/dist/bundle.json", import.meta.url);

it.skipIf(!existsSync(BUNDLE))("data/labels.json and data/interfaces.json are the bundle of readback-labels", () => {
  const labels = JSON.parse(readFileSync(new URL("../../data/labels.json", import.meta.url), "utf8")) as {
    version: number;
    labels: Record<string, { descriptor: unknown; review: unknown }>;
    phrases: unknown;
    tokens: unknown;
  };
  const interfaces = JSON.parse(readFileSync(new URL("../../data/interfaces.json", import.meta.url), "utf8")) as Record<string, string[]>;
  const combined = {
    ...labels,
    labels: Object.fromEntries(
      Object.entries(labels.labels).map(([hash, entry]) => [hash, { ...entry, spec: interfaces[hash] }]),
    ),
  };
  expect(combined).toEqual(JSON.parse(readFileSync(BUNDLE, "utf8")));
});

describe("examples", () => {
  it.each(EXAMPLES)("$id is explained only when a label file exists", async (example) => {
    const outcome = await readExample(example);
    if (!outcome.ok) throw new Error(outcome.problem);
    const views = outcome.reading.transaction?.operations.map(({ invocation }) => invocation?.described);
    expect(views).toEqual([example.id !== "unknown"]);
    for (const review of outcome.reading.sources.values()) expect(Object.values(LABELS).map((file) => file.review)).toContain(review);
  });
});

it("a text that is not a transaction makes no request", async () => {
  await expect(readText("hello", "mainnet")).resolves.toEqual({ ok: false, problem: "unknown" });
  await expect(readText("", "mainnet")).resolves.toEqual({ ok: false, problem: "empty" });
});

it("64 characters that can be a private key make no request before the person agrees", async () => {
  const before = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = () => {
    requests++;
    return Promise.reject(new Error("no network in a test"));
  };
  try {
    const text = sha256("a hash or a key");
    for (const form of [text, text.toUpperCase(), ` ${text}\n`]) {
      await expect(readText(form, "mainnet")).resolves.toEqual({ ok: false, problem: "hash" });
    }
    expect(requests).toBe(0);
    await expect(readText(text, "mainnet", true)).resolves.toEqual({ ok: false, problem: "network" });
    expect(requests).toBeGreaterThan(0);
  } finally {
    globalThis.fetch = before;
  }
});

it("an RPC server that does not answer returns the raw transaction alongside networkError (WEB-2)", async () => {
  const before = globalThis.fetch;
  globalThis.fetch = () => Promise.reject(new Error("no network in a test"));
  try {
    const text = envelope([invokeOp({ contract: USDC_SAC, fn: "transfer", args: [addr(ACCOUNT), addr(ACCOUNT), i128(1)] })], ACCOUNT);
    const outcome = await readText(text, "mainnet");
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) throw new Error(outcome.problem);
    expect(outcome.reading).toMatchObject({
      networkError: true,
      transaction: {
        source: ACCOUNT,
        operations: [{ invocation: { contract: USDC_SAC, functionName: "transfer", described: false } }],
      },
    });
    expect(outcome.reading.transaction?.operations[0]?.invocation?.raw.map((l) => l.value)).toEqual([ACCOUNT, ACCOUNT, "1"]);
  } finally {
    globalThis.fetch = before;
  }
});

/** Each text in the messages. A function gives its text for the number 2. */
const texts = (value: unknown): string[] => {
  if (typeof value === "function") return [String((value as (...args: unknown[]) => unknown)(2, 3))];
  return typeof value === "object" && value !== null ? Object.values(value).flatMap(texts) : [String(value)];
};
const shape = (value: unknown): unknown => (typeof value === "object" && value !== null
  ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : typeof value);

describe.each(Object.keys(LOCALES) as (keyof typeof LOCALES)[])("the messages in %s", (locale) => {
  it("have each text of the English messages", () => {
    expect(shape(MESSAGES[locale])).toEqual(shape(MESSAGES.en));
    if (locale !== "en") expect(MESSAGES[locale].unreviewed).not.toBe("");
  });
  it("do not say that something is safe, trusted or a verified contract (PRD S1)", () => {
    const found = texts(MESSAGES[locale]).filter((text) => /\bsafe(ly)?\b|\btrusted\b|verified contract|(?<!\p{L})(segur[oa]s?|confiables?|sûre?s?|fiables?)(?!\p{L})/iu.test(text));
    expect(found).toEqual([]);
  });
  it("use no XDR words, except the name of the button in the wallet", () => {
    const { check, learn, result } = MESSAGES[locale];
    expect([...texts(check), ...texts(learn), ...texts(result)].map((text) => text.replace(/“XDR”|« XDR »/g, "")).filter((text) => /\bXDR\b|envelope|preimage|\bScVal\b/i.test(text))).toEqual([]);
  });
});
