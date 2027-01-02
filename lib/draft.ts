import * as xdr from "@stellar/stellar-sdk/xdr";
import {
  type DescriptorDocument, type FieldDescriptor, type InvocationView, type PathStep, readInvocation, type Resolver,
} from "stellar-readback";
import { EXAMPLE_END_TIME } from "./example-time.ts";

type TypeJson = string | {
  option?: { value_type: TypeJson };
  vec?: { element_type: TypeJson };
  map?: { key_type: TypeJson; value_type: TypeJson };
  tuple?: { value_types: TypeJson[] };
  bytes_n?: { n: number };
  udt?: { name: string };
};
interface Member { name: string; type: TypeJson }
type EntryJson = {
  function_v0?: { name: string; inputs: Member[] };
  udt_struct_v0?: { name: string; fields: Member[] };
  udt_union_v0?: { name: string; cases: { void_v0?: { name: string }; tuple_v0?: { name: string; type: TypeJson[] } }[] };
  udt_enum_v0?: { name: string; cases: { value: number }[] };
};

export interface Contract { id: string; hash: string; entries: xdr.ScSpecEntry[]; functions: { name: string; inputs: Member[] }[] }

const json = (entries: xdr.ScSpecEntry[]): EntryJson[] => entries.map((entry) => entry.toJson() as EntryJson);

export function openContract(id: string, hash: string, entries: xdr.ScSpecEntry[]): Contract {
  const functions = json(entries).flatMap((entry) => (entry.function_v0 ? [entry.function_v0] : []))
    .filter(({ name }) => !name.startsWith("__"))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { id, hash, entries, functions };
}

export const specFromText = (entries: string[]): xdr.ScSpecEntry[] =>
  entries.map((entry) => xdr.ScSpecEntry.fromXdr(entry, "base64") as xdr.ScSpecEntry);

export const pathToText = (path: PathStep[]): string => path.join(".");
export const textToPath = (text: string): PathStep[] =>
  text.split(".").map((step, index) => (index > 0 && /^(0|-?[1-9]\d{0,9})$/.test(step) ? Number(step) : step));

export function wordsToText(values: Record<string, string>): string {
  return Object.entries(values).map(([key, word]) => `${key}=${word}`).join("\n");
}
export function textToWords(text: string): Record<string, string> {
  const pairs = text.split("\n").filter((line) => line.trim() !== "").map((line): [string, string] => {
    const at = line.indexOf("=");
    return at < 0 ? [line.trim(), ""] : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  });
  return Object.fromEntries(pairs);
}

/** A field with only the keys that its format permits. */
export function withFormat(field: FieldDescriptor, format: FieldDescriptor["format"]): FieldDescriptor {
  const base = { path: field.path, label: field.label };
  switch (format) {
    case undefined: return base;
    case "amount": return { ...base, format, token: { self: true } };
    case "percent": return { ...base, format, decimals: 2 };
    case "bool": return { ...base, format, true: "Yes", false: "No" };
    case "enum": return { ...base, format, values: { "0": "" } };
    default: return { ...base, format };
  }
}

const TOKEN = "CAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQC526";
const PERSON = "GAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQDZ7H";
const LIST = 2; // items in each made-up list
const DEPTH = 8;

/** Made-up arguments that agree with the interface, so that the editor can show a result. */
function sampleArguments(contract: Contract, inputs: Member[], fields: FieldDescriptor[]): object[] {
  const entries = json(contract.entries);
  const at = (path: PathStep[], wanted: PathStep[]): boolean =>
    path.length === wanted.length && path.every((step, i) => step === wanted[i] || (typeof step === "number" && step - LIST === wanted[i]));
  const isToken = (path: PathStep[]): boolean => fields.some(({ token }) => token !== undefined && "path" in token && at(path, token.path));
  const number = (path: PathStep[], usual: string): string => {
    const field = fields.find((item) => at(path, item.path));
    if (field?.format === "enum") return Object.keys(field.values ?? {})[0] ?? usual;
    if (field?.format === "timestamp") return EXAMPLE_END_TIME;
    if (field?.format === "duration") return "86400";
    return usual;
  };
  const make = (type: TypeJson, path: PathStep[]): unknown => {
    if (path.length > DEPTH) return "void";
    if (typeof type === "string") {
      switch (type) {
        case "address": case "muxed_address": return { address: isToken(path) ? TOKEN : PERSON };
        case "bool": return { bool: true };
        case "u32": case "i32": return { [type]: Number(number(path, "1")) };
        case "u64": case "i64": case "timepoint": case "duration": return { [type]: number(path, "1") };
        case "u128": case "i128": case "u256": case "i256": return { [type]: number(path, "250000000") };
        case "bytes": return { bytes: "00" };
        case "string": case "symbol": return { [type]: "text" };
        default: return "void";
      }
    }
    if (type.option) return make(type.option.value_type, path);
    if (type.vec) {
      const { element_type } = type.vec;
      return { vec: Array.from({ length: LIST }, (_, index) => make(element_type, [...path, index])) };
    }
    if (type.map) return { map: [] };
    if (type.tuple) return { vec: type.tuple.value_types.map((item, index) => make(item, [...path, index])) };
    if (type.bytes_n) return { bytes: "00".repeat(type.bytes_n.n) };
    const name = type.udt?.name;
    for (const entry of entries) {
      if (entry.udt_struct_v0?.name === name && entry.udt_struct_v0) {
        const members = entry.udt_struct_v0.fields;
        if (members.length > 0 && members.every((member, index) => member.name === String(index))) {
          return { vec: members.map((member, index) => make(member.type, [...path, index])) };
        }
        const sorted = [...members].sort((a, b) => (a.name < b.name ? -1 : 1));
        return { map: sorted.map((member) => ({ key: { symbol: member.name }, val: make(member.type, [...path, member.name]) })) };
      }
      if (entry.udt_enum_v0?.name === name) return { u32: Number(number(path, String(entry.udt_enum_v0?.cases[0]?.value ?? 0))) };
      if (entry.udt_union_v0?.name === name) {
        const first = entry.udt_union_v0?.cases[0];
        const items = first?.tuple_v0?.type.map((item, index) => make(item, [...path, index + 1])) ?? [];
        return { vec: [{ symbol: first?.void_v0?.name ?? first?.tuple_v0?.name ?? "none" }, ...items] };
      }
    }
    return "void";
  };
  return inputs.map((input) => make(input.type, [input.name]) as object);
}

/** Shows a function with made-up values. It needs no network. */
export async function preview(contract: Contract, document: DescriptorDocument, name: string): Promise<InvocationView | null> {
  const inputs = contract.functions.find((item) => item.name === name)?.inputs;
  if (!inputs) return null;
  const resolver: Resolver = {
    contract: async (id) => (id === contract.id
      ? { kind: "wasm", wasmHash: contract.hash, spec: contract.entries }
      : { kind: "wasm", wasmHash: "0".repeat(64), spec: null }),
    token: async () => [{ decimals: 7, symbol: "TOKEN", source: "curated" }],
  };
  try {
    const args = sampleArguments(contract, inputs, document.functions[name]?.fields ?? [])
      .map((value) => xdr.ScVal.fromJson(value as Parameters<typeof xdr.ScVal.fromJson>[0]) as xdr.ScVal);
    return await readInvocation({ contract: contract.id, functionName: name, args }, {
      networkPassphrase: "", resolver, descriptors: { find: async () => JSON.stringify(document) },
    });
  } catch {
    return null;
  }
}
