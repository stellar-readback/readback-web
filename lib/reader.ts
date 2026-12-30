import {
  type AuthEntryView, type ContractInfo, readAuthPreimage, type ReadContext, readTransaction, type Resolver,
  type TransactionView,
} from "stellar-readback";
import { createRpcResolver, findTransaction } from "stellar-readback/rpc";
import { type Example, exampleResolver } from "./examples.ts";
import { classifyInput, compact, type InputKind } from "./input.ts";
import { LABELS, type Review } from "./labels.ts";
import { type NetworkId, NETWORKS } from "./networks.ts";

export type Problem = Exclude<InputKind, "transaction" | "auth_preimage"> | "not_found" | "network" | "wrong_network" | "unreadable";

export interface Reading {
  transaction?: TransactionView;
  entry?: AuthEntryView;
  /** Set for a transaction that already ran. */
  past?: { successful: boolean; ledger: number };
  /** When the page read the text, in milliseconds since 1970. Not set for an example or a transaction that already ran. */
  readAt?: number;
  /** Set when contract resolution hit a network error; raw values are still shown. */
  networkError?: boolean;
  /** The network that the page used for this result. */
  network?: NetworkId;
  /** The label file that each contract uses. */
  sources: Map<string, Review>;
}
export type Outcome = { ok: true; reading: Reading } | { ok: false; problem: Problem };

function context(networkPassphrase: string, resolver: Resolver): { ctx: ReadContext; sources: Map<string, Review>; failed: () => boolean } {
  const sources = new Map<string, Review>();
  let failed = false;
  const contract = async (id: string): Promise<ContractInfo> => {
    try {
      const info = await resolver.contract(id);
      const label = info.kind === "wasm" ? LABELS[info.wasmHash] : undefined;
      if (label) sources.set(id, label.review);
      return info;
    } catch (error) {
      failed = true; // core would show this contract as raw, but the cause is the network
      throw error;
    }
  };
  return {
    sources,
    failed: () => failed,
    ctx: {
      networkPassphrase,
      resolver: { contract, token: (id) => resolver.token(id) },
      descriptors: { find: async (hash) => (Object.hasOwn(LABELS, hash) ? JSON.stringify(LABELS[hash]?.descriptor) : null) },
    },
  };
}

async function decode(
  xdr: string, kind: "transaction" | "auth_preimage", networkId: NetworkId, networkPassphrase: string, resolver: Resolver,
): Promise<Reading> {
  const { ctx, sources, failed } = context(networkPassphrase, resolver);
  const reading: Reading = kind === "transaction"
    ? { transaction: await readTransaction(xdr, ctx), network: networkId, sources }
    : { entry: await readAuthPreimage(xdr, ctx), network: networkId, sources };
  return failed() ? { ...reading, networkError: true } : reading;
}

const codeOf = (error: unknown): unknown => (typeof error === "object" && error !== null && "code" in error ? error.code : undefined);

/**
 * Reads pasted text. Only contract IDs, ledger keys and a transaction hash go to the RPC server.
 * A raw private key can have the same form as a hash. Thus the problem "hash" asks the person first, and
 * `sendHash` must be true only after they agree.
 */
export async function readText(text: string, networkId: NetworkId, sendHash = false): Promise<Outcome> {
  const { kind } = classifyInput(text);
  if (kind === "empty" || kind === "secret" || kind === "too_long" || kind === "unknown" || (kind === "hash" && !sendHash)) {
    return { ok: false, problem: kind };
  }
  const network = NETWORKS[networkId];
  const value = compact(text);
  try {
    if (kind !== "hash") {
      const reading = await decode(value, kind, networkId, network.networkPassphrase, createRpcResolver(network));
      return { ok: true, reading: { ...reading, readAt: Date.now() } };
    }
    const found = await findTransaction(network, value);
    if (found.status === "not_found") return { ok: false, problem: "not_found" };
    const resolver = createRpcResolver({ ...network, asOfLedger: found.ledger });
    const reading = await decode(found.envelopeXdr, "transaction", networkId, network.networkPassphrase, resolver);
    return { ok: true, reading: { ...reading, past: { successful: found.successful, ledger: found.ledger } } };
  } catch (error) {
    if (codeOf(error) === "rpc_error") return { ok: false, problem: "network" };
    return { ok: false, problem: codeOf(error) === "wrong_network" ? "wrong_network" : "unreadable" };
  }
}

/** Reads a built-in example. It needs no network. */
export async function readExample(example: Example): Promise<Outcome> {
  try {
    return { ok: true, reading: await decode(example.xdr, "transaction", "mainnet", NETWORKS.mainnet.networkPassphrase, exampleResolver) };
  } catch {
    return { ok: false, problem: "unreadable" };
  }
}
