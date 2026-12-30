import { MuxedAccount, StrKey } from "@stellar/stellar-sdk";

export type Payer =
  /** The address that approves is the source of the operation. */
  | { kind: "source" }
  | { kind: "different"; payer: string; source: string }
  /** The rule has no `auth`, or there is no operation source to compare against. */
  | { kind: "not_known" };

function baseAccount(address: string): string {
  if (StrKey.isValidMed25519PublicKey(address)) {
    return MuxedAccount.fromAddress(address, "0").baseAccount().accountId();
  }
  return address;
}

/** Compares the address that approves (`authAddress`) with the source of the operation. */
export function findPayer(authAddress: string | undefined, source: string | undefined): Payer {
  if (authAddress === undefined || source === undefined) return { kind: "not_known" };
  if (baseAccount(authAddress) === baseAccount(source)) return { kind: "source" };
  return { kind: "different", payer: authAddress, source };
}
