import * as xdr from "@stellar/stellar-sdk/xdr";
import type { ContractInfo, Resolver } from "stellar-readback";
import recorded from "@/data/examples.json" with { type: "json" };
import { LABELS } from "./labels.ts";

export type ExampleId = "transfer" | "swap" | "unknown";
export interface Example { id: ExampleId; xdr: string }

type Recorded = { asset: string } | { wasmHash: string; spec?: string[] };
const contracts = recorded.contracts as Record<string, Recorded>;

export const EXAMPLES = recorded.examples as Example[];

const specOf = (entries: string[]): xdr.ScSpecEntry[] =>
  entries.map((entry) => xdr.ScSpecEntry.fromXdr(entry, "base64") as xdr.ScSpecEntry);

/** Contract data that `npm run examples` recorded from mainnet. */
export const exampleResolver: Resolver = {
  contract: async (id): Promise<ContractInfo> => {
    const found = Object.hasOwn(contracts, id) ? contracts[id] : undefined;
    if (!found) return { kind: "unresolved", reason: "contract_unresolved" };
    if ("asset" in found) return { kind: "stellar_asset", asset: found.asset };
    return { kind: "wasm", wasmHash: found.wasmHash, spec: specOf(found.spec ?? LABELS[found.wasmHash]?.spec ?? []) };
  },
  token: async () => [],
};
