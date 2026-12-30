import { StrKey } from "@stellar/stellar-sdk";
import * as xdr from "@stellar/stellar-sdk/xdr";

export type InputKind = "transaction" | "auth_preimage" | "hash" | "secret" | "empty" | "too_long" | "unknown";

/** Maximum accepted input length (well above a 100-operation Stellar transaction). */
export const MAX_INPUT_CHARS = 200_000;

const PHRASE_WORDS = 12; // the shortest seed phrase

/** True for a run of 12 words or more, with or without numbers in front of them. */
function hasSeedPhrase(text: string): boolean {
  let run = 0;
  for (const token of text.split(/[\s,;|-]+/)) {
    const word = token.replace(/^\d+[.):]*/, "").replace(/^\P{L}+|\P{L}+$/gu, "");
    if (word === "") continue;
    run = /^[\p{L}\p{M}]{2,12}$/u.test(word) ? run + 1 : 0;
    if (run >= PHRASE_WORDS) return true;
  }
  return false;
}

/**
 * True when the text is a secret key, or has one inside it. Spaces and signs such as / do not hide a key.
 * A transaction can have the same letters by chance, so a key inside longer text must also have a correct checksum.
 */
function hasSecretKey(text: string): boolean {
  const joined = text.replace(/[^A-Za-z0-9+/=]/g, "");
  if (/^(?:S[A-Z2-7]{55}|s[a-z2-7]{55})$/.test(joined)) return true;
  // The look-ahead also finds keys that start inside a different match.
  return [...text.replace(/[^A-Za-z0-9]/g, "").matchAll(/(?=(S[A-Z2-7]{55}|s[a-z2-7]{55}))/g)]
    .some(([, key = ""]) => StrKey.isValidEd25519SecretSeed(key.toUpperCase()));
}

const decodes = (type: { fromXdr(text: string, format: "base64"): unknown }, text: string): boolean => {
  try {
    type.fromXdr(text, "base64");
    return true;
  } catch {
    return false;
  }
};

/** Removes spaces and line breaks that copying can add. */
export const compact = (text: string): string => text.replace(/\s+/g, "");

/** Finds what a person pasted. Text with a secret is never decoded, stored or sent. */
export function classifyInput(text: string): { kind: InputKind } {
  if (text.length > MAX_INPUT_CHARS) return { kind: "too_long" };
  if (text.trim() === "") return { kind: "empty" };
  if (hasSecretKey(text) || hasSeedPhrase(text)) return { kind: "secret" };
  const value = compact(text);
  if (/^[0-9a-f]{64}$/i.test(value)) return { kind: "hash" };
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return { kind: "unknown" };
  if (decodes(xdr.TransactionEnvelope, value)) return { kind: "transaction" };
  if (decodes(xdr.HashIdPreimage, value)) return { kind: "auth_preimage" };
  return { kind: "unknown" };
}
