// One page with a network that this file controls. No request leaves the computer.
import { existsSync, readFileSync } from "node:fs";
import { StrKey, xdr } from "@stellar/stellar-sdk";
import { type Page, test as base } from "@playwright/test";
import { type Json, sha256, TOKEN, USDC, USDC_SAC, XLM_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { FakeLedger, type Params, wasmWithSpec } from "../../../readback-core/tests/helpers/fake-ledger.ts";
import { NETWORKS } from "../../lib/networks.ts";

// Accounts with ordinary bytes. The accounts of readback-core repeat one byte, and tests/unit/input.test.ts shows what that causes.
const person = (name: string): string => StrKey.encodeEd25519PublicKey(Buffer.from(sha256(name), "hex"));
export const [ALICE, BOB, CAROL] = [person("alice"), person("bob"), person("carol")] as const;
export const keyBytes = (id: string): Buffer => Buffer.from(StrKey.decodeEd25519PublicKey(id));

interface Pack { intents: Record<string, { title: string; sentence?: string }>; labels: Record<string, string> }
interface LabelFile { descriptor: { functions: Record<string, { fields?: { path: (string | number)[] }[] }> }; review: { name: string; contracts: string[] } }
export const LABELS = JSON.parse(readFileSync(new URL("../../data/labels.json", import.meta.url), "utf8")) as { labels: Record<string, LabelFile>; phrases: Record<"en" | "es" | "fr", Pack> };
const INTERFACES = JSON.parse(readFileSync(new URL("../../data/interfaces.json", import.meta.url), "utf8")) as Record<string, string[]>;

/** The sentence that the phrase pack gives for these values. */
export function phrase(locale: "en" | "es" | "fr", intent: string, values: Record<string, string>): string {
  const sentence = LABELS.phrases[locale].intents[intent]?.sentence;
  if (sentence === undefined) throw new Error(`no sentence for ${intent}`);
  return sentence.replace(/\{([^{}]*)\}/g, (_match, label: string) => {
    const value = values[label];
    if (value === undefined) throw new Error(`the test needs a value for ${label}`);
    return value;
  });
}

export function labelFile(name: string): { hash: string; file: LabelFile } {
  const found = Object.entries(LABELS.labels).find(([, file]) => file.review.name === name);
  if (!found) throw new Error(`no label file for ${name}`);
  return { hash: found[0], file: found[1] };
}

/** Puts a contract on the fake network with the hash and the interface of a real one. */
export function deploy(ledger: FakeLedger, contract: string, name: string): void {
  const { hash } = labelFile(name);
  const fixture = new URL(`../fixtures/wasm/${hash}.wasm`, import.meta.url);
  const spec = INTERFACES[hash] ?? [];
  const code = existsSync(fixture)
    ? new Uint8Array(readFileSync(fixture))
    : wasmWithSpec(spec.map((entry) => xdr.ScSpecEntry.fromXdr(entry, "base64") as xdr.ScSpecEntry));
  ledger.code(code, hash);
  ledger.instance(contract, { wasm: hash });
}

export const asset = (ledger: FakeLedger, contract: string, name: string): void => {
  const storage: Json = [{ key: { symbol: "METADATA" }, val: { map: [{ key: { symbol: "name" }, val: { string: name } }] } }];
  ledger.instance(contract, "stellar_asset", 100, storage);
};

export interface Net {
  ledger: FakeLedger;
  /** Each request to another host, with its address and body. */
  sent: { url: string; body: string }[];
  /** Each request to the site itself. */
  own: { url: string; body: string }[];
  down: boolean;
}

export const test = base.extend<{ net: Net; errors: string[] }>({
  net: [async ({ page, baseURL }, use) => {
    const ledger = new FakeLedger();
    asset(ledger, USDC_SAC, USDC);
    asset(ledger, XLM_SAC, "native");
    deploy(ledger, TOKEN, "Soroswap pair token");
    ledger.results["decimals"] = { u32: 7 };
    ledger.results["symbol"] = { string: "POOL" };
    const net: Net = { ledger, sent: [], own: [], down: false };
    const rpc = Object.values(NETWORKS).map(({ rpcUrl }) => new URL(rpcUrl).host);
    await page.route("**/*", async (route) => {
      const request = route.request();
      const seen = { url: request.url(), body: request.postData() ?? "" };
      if (request.url().startsWith(baseURL ?? "")) {
        net.own.push(seen);
        return route.continue();
      }
      if (/^(data|blob):/.test(request.url())) return route.continue();
      net.sent.push(seen);
      const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
      if (net.down || !rpc.includes(new URL(request.url()).host)) return route.abort();
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      return route.fulfill({ headers, json: ledger.reply(request.postDataJSON() as { id: unknown; method: string; params: Params }) });
    });
    await use(net);
  }, { auto: true }],
  // A page error is a failure of each test.
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(errors);
    base.expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect } from "@playwright/test";

/** Gives the files with the code of the page late, as on a slow connection. */
export async function slowCode(page: Page): Promise<void> {
  await page.route("**/_next/static/**/*.js", async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 1_500); });
    await route.fallback();
  });
}

/** Opens the page and waits for the first example, so that the page reacts to input. */
export async function open(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("sentence").first().waitFor();
}
export async function read(page: Page, text: string): Promise<void> {
  await page.locator("#input").fill(text);
  await page.locator("form button[type=submit]").click();
}
