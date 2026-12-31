import {
  type AuthEntryView, type AuthNodeView, type ContractInfo, readAuthPreimage, type ReadContext, readTransaction,
  type Resolver, type TransactionView,
} from "stellar-readback";
import { createRpcResolver, fetchLatestLedger, findTransaction } from "stellar-readback/rpc";
import { type Example, exampleResolver } from "./examples.ts";
import { isEndLedgerLine } from "./facts.ts";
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
  /** Latest ledger sequence from the RPC server for a live reading that has an end ledger. */
  latestLedger?: number;
  /** Set when contract resolution hit a network error; raw values are still shown. */
  networkError?: boolean;
  /** The network that the page used for this result. */
  network?: NetworkId;
  /** Set for a built-in example. */
  example?: boolean;
  /** The label file that each contract uses. */
  sources: Map<string, Review>;
}
export type Outcome = { ok: true; reading: Reading } | { ok: false; problem: Problem };

const codeOf = (error: unknown): unknown => (typeof error === "object" && error !== null && "code" in error ? error.code : undefined);
const isAborted = (error: unknown, signal?: AbortSignal): boolean => codeOf(error) === "aborted" || Boolean(signal?.aborted);

function context(
  networkPassphrase: string, resolver: Resolver, signal?: AbortSignal,
): { ctx: ReadContext; sources: Map<string, Review>; failed: () => boolean } {
  const sources = new Map<string, Review>();
  let failed = false;
  const record = (id: string, info: ContractInfo): void => {
    const label = info.kind === "wasm" && Object.hasOwn(LABELS, info.wasmHash) ? LABELS[info.wasmHash] : undefined;
    if (label) sources.set(id, label.review);
  };
  const contract = async (id: string): Promise<ContractInfo> => {
    try {
      const info = await resolver.contract(id);
      record(id, info);
      return info;
    } catch (error) {
      if (!isAborted(error, signal)) failed = true; // core would show this contract as raw, but the cause is the network
      throw error;
    }
  };
  const batchContracts = resolver.contracts;
  const wrappedResolver: Resolver = {
    contract,
    ...(batchContracts === undefined ? {} : {
      contracts: async (ids: string[]) => {
        try {
          const map = await batchContracts(ids);
          for (const [id, info] of map) record(id, info);
          return map;
        } catch (error) {
          if (!isAborted(error, signal)) failed = true;
          throw error;
        }
      },
    }),
    token: (id) => resolver.token(id),
  };
  return {
    sources,
    failed: () => failed,
    ctx: {
      networkPassphrase,
      resolver: wrappedResolver,
      descriptors: { find: async (hash) => (Object.hasOwn(LABELS, hash) ? JSON.stringify(LABELS[hash]?.descriptor) : null) },
      ...(signal === undefined ? {} : { signal }),
    },
  };
}

function nodeHasEndLedger(node: AuthNodeView): boolean {
  if (!("kind" in node.invocation) && node.invocation.described && node.invocation.fields.some(isEndLedgerLine)) {
    return true;
  }
  return node.children.some(nodeHasEndLedger);
}

function hasEndLedger(reading: Reading): boolean {
  if (reading.entry) return reading.entry.expirationLedger !== null || nodeHasEndLedger(reading.entry.root);
  if (!reading.transaction) return false;
  return reading.transaction.operations.some((op) =>
    (op.invocation?.described && op.invocation.fields.some(isEndLedgerLine))
    || op.auth.some((item) => item.expirationLedger !== null || nodeHasEndLedger(item.root)),
  );
}

async function decode(
  xdr: string, kind: "transaction" | "auth_preimage", networkId: NetworkId, networkPassphrase: string, resolver: Resolver,
  signal?: AbortSignal,
): Promise<Reading> {
  const { ctx, sources, failed } = context(networkPassphrase, resolver, signal);
  const reading: Reading = kind === "transaction"
    ? { transaction: await readTransaction(xdr, ctx), network: networkId, sources }
    : { entry: await readAuthPreimage(xdr, ctx), network: networkId, sources };
  return failed() ? { ...reading, networkError: true } : reading;
}

/**
 * Reads pasted text. Only contract IDs, ledger keys and a transaction hash go to the RPC server.
 * A raw private key can have the same form as a hash. Thus the problem "hash" asks the person first, and
 * `sendHash` must be true only after they agree.
 */
export async function readText(text: string, networkId: NetworkId, sendHash = false, signal?: AbortSignal): Promise<Outcome> {
  const { kind } = classifyInput(text);
  if (kind === "empty" || kind === "secret" || kind === "too_long" || kind === "unknown" || (kind === "hash" && !sendHash)) {
    return { ok: false, problem: kind };
  }
  const network = NETWORKS[networkId];
  const rpcOptions = signal === undefined ? network : { ...network, signal };
  const value = compact(text);
  try {
    if (kind !== "hash") {
      const reading = await decode(value, kind, networkId, network.networkPassphrase, createRpcResolver(rpcOptions), signal);
      let latestLedger: number | undefined;
      if (!reading.networkError && hasEndLedger(reading)) {
        latestLedger = await fetchLatestLedger(rpcOptions).catch((error: unknown) => {
          if (isAborted(error, signal)) throw error;
          return undefined;
        });
      }
      return {
        ok: true,
        reading: {
          ...reading,
          readAt: Date.now(),
          ...(latestLedger === undefined ? {} : { latestLedger }),
        },
      };
    }
    const found = await findTransaction(rpcOptions, value);
    if (found.status === "not_found") return { ok: false, problem: "not_found" };
    const resolver = createRpcResolver({ ...rpcOptions, asOfLedger: found.ledger });
    const reading = await decode(found.envelopeXdr, "transaction", networkId, network.networkPassphrase, resolver, signal);
    return { ok: true, reading: { ...reading, past: { successful: found.successful, ledger: found.ledger } } };
  } catch (error) {
    if (isAborted(error, signal)) throw error;
    if (codeOf(error) === "rpc_error") return { ok: false, problem: "network" };
    return { ok: false, problem: codeOf(error) === "wrong_network" ? "wrong_network" : "unreadable" };
  }
}

/** Reads a built-in example. It needs no network. */
export async function readExample(example: Example): Promise<Outcome> {
  try {
    const reading = await decode(example.xdr, "transaction", "mainnet", NETWORKS.mainnet.networkPassphrase, exampleResolver);
    return { ok: true, reading: { ...reading, example: true } };
  } catch {
    return { ok: false, problem: "unreadable" };
  }
}
