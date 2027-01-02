// Makes data/examples.json: three transactions that the browser can explain with no network.
// The contracts are real mainnet contracts. The accounts are made from fixed text, so nobody has their keys.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { StrKey } from "@stellar/stellar-sdk";
import * as xdr from "@stellar/stellar-sdk/xdr";
import { createRpcResolver } from "stellar-readback/rpc";
import { EXAMPLE_END_TIME } from "../lib/example-time.ts";
import { NETWORKS } from "../lib/networks.ts";

const XLM = "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA";
const USDC = "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75";
const ROUTER = "CAG5LRYQ5JVEUI5TEID72EYOVX44TTUJT5BQR2J6J77FH65PCCFAJDDH"; // Soroswap
const PAIR = "CB46LMGJC7SYSH4C7SBNLV635OX5BSNQDGRR32NRXAV7N2AVNZMQUJ3A"; // a Soroswap pool, used as the receiver in the example
const BATCH = "CCISQHV7UC3NZQ5WGADCNDYCG4FRWNKPISEGPLKADC3FFYEBG7QYIPRO"; // no label file
const FARM = "CDL74RF5BLYR2YBLCCI7F5FB6TPSCLKEJUBSD2RSVWZ4YHF3VMFAIGWA";

const account = (name: string): string =>
  StrKey.encodeEd25519PublicKey(createHash("sha256").update(`readback example ${name}`).digest());
const me = account("sender");
const friend = account("receiver");

const address = (value: string) => ({ address: value });
const i128 = (value: bigint) => ({ i128: value.toString() });
interface Call { contract: string; fn: string; args: object[]; below?: Call[] }

const call = ({ contract, fn, args }: Call) => ({ contract_address: contract, function_name: fn, args });
const permission = (item: Call): object => ({
  function: { contract_fn: call(item) },
  sub_invocations: (item.below ?? []).map(permission),
});
type Json = Parameters<typeof xdr.TransactionEnvelope.fromJson>[0];
const transaction = (item: Call): string => xdr.TransactionEnvelope.fromJson({
  tx: {
    tx: {
      source_account: me, fee: 100000, seq_num: "1", cond: "none", memo: "none", ext: "v0",
      operations: [{
        source_account: null,
        body: {
          invoke_host_function: {
            host_function: { invoke_contract: call(item) },
            auth: [{ credentials: "source_account", root_invocation: permission(item) }],
          },
        },
      }],
    },
    signatures: [],
  },
} as unknown as Json).toXdr("base64");

const examples = [
  { id: "transfer", xdr: transaction({ contract: USDC, fn: "transfer", args: [address(me), address(friend), i128(250_000_000n)] }) },
  {
    id: "swap",
    xdr: transaction({
      contract: ROUTER,
      fn: "swap_exact_tokens_for_tokens",
      args: [i128(1_000_000_000n), i128(240_000_000n), { vec: [address(XLM), address(USDC)] }, address(me), { u64: EXAMPLE_END_TIME }],
      below: [{ contract: XLM, fn: "transfer", args: [address(me), address(PAIR), i128(1_000_000_000n)] }],
    }),
  },
  {
    id: "unknown",
    xdr: transaction({
      contract: BATCH, fn: "batch_plant",
      args: [address(me), address(FARM), { vec: [address(me), address(friend)] }, { vec: [i128(5_000_000n), i128(5_000_000n)] }],
    }),
  },
];

const resolver = createRpcResolver(NETWORKS.mainnet);
const contracts: Record<string, object> = {};
for (const id of [XLM, USDC, ROUTER, BATCH]) {
  const info = await resolver.contract(id);
  if (info.kind === "stellar_asset") contracts[id] = { asset: info.asset };
  else if (info.kind === "wasm") {
    // Store each example's own interface so the Check page does not load data/interfaces.json.
    contracts[id] = { wasmHash: info.wasmHash, spec: info.spec?.map((entry) => entry.toXdr("base64")) };
  } else throw new Error(`${id} is not on the network.`);
}

writeFileSync(join(import.meta.dirname, "..", "data", "examples.json"), `${JSON.stringify({ examples, contracts }, null, 2)}\n`);
console.log("data/examples.json is updated.");
