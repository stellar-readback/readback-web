import { type InvocationView, type Line, type OperationView, type PhrasePack, sentenceParts } from "stellar-readback";
import type { LabelSource } from "./label-source.ts";
import { sameCode, tokenForAsset } from "./labels.ts";
import type { Messages } from "./messages.ts";
import { findPayer } from "./payer.ts";

const ADDRESS = /\b[GCM][A-Z2-7]{55}(?:[A-Z2-7]{13})?\b/g;
const ISSUED = /^(\S+) ([A-Za-z0-9]{1,12}):(G[A-Z2-7]{55})$/;

/** Only for the sentence. The full address is always in the details below it. */
export const shorten = (text: string): string => text.replace(ADDRESS, (id) => `${id.slice(0, 5)}…${id.slice(-5)}`);

/** An amount of a Stellar asset: "25 USDC:G…". An unverified name can imitate this form, so it never counts. */
export function issuedAmount(line: Line): { amount: string; code: string; issuer: string; domain?: string } | null {
  const match = line.unverified || line.unscaled ? null : ISSUED.exec(line.value);
  if (!match) return null;
  const [, amount = "", code = "", issuer = ""] = match;
  const domain = tokenForAsset(`${code}:${issuer}`)?.home_domain;
  return { amount, code, issuer, ...(domain === undefined ? {} : { domain }) };
}

const own = <T>(table: Record<string, T>, key: string): T | undefined => (Object.hasOwn(table, key) ? table[key] : undefined);

export const labelText = (label: string, pack: PhrasePack): string => own(pack.labels, label) ?? label;

/** The value in the language of the reader. Values that came from the call are never translated. */
export function valueText(line: Line, pack: PhrasePack): string {
  if (line.unverified) return line.value;
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(line.value)) {
    return new Intl.DateTimeFormat(pack.locale, { dateStyle: "long", timeStyle: "long", timeZone: "UTC" }).format(new Date(line.value));
  }
  return own(pack.labels, line.value) ?? line.value;
}

export function sentence(view: InvocationView, pack: PhrasePack): string {
  return sentenceParts(view, pack).map((part) => {
    if (typeof part === "string") return shorten(part);
    const issued = issuedAmount(part);
    if (issued) {
      return issued.domain !== undefined
        ? `${issued.amount} ${issued.code}`
        : `${issued.amount} ${issued.code} (${shorten(issued.issuer)})`;
    }
    return shorten(valueText(part, pack));
  }).join("");
}

/** What a reader must know because the labels do not say it. */
export function gaps(
  view: InvocationView, t: Messages, pack: PhrasePack, source?: LabelSource, operationSource?: string,
): string[] {
  if (!view.described) {
    if (view.reason === "no_auth_path") return [t.result.noApprovalProof];
    return [t.result.unexplained, ...(view.reason === "contract_unresolved" ? [t.result.checkNetwork] : [])];
  }
  const found: string[] = [];
  if (source?.kind === "same_code") found.push(t.result.otherContract);
  const payer = findPayer(view.authAddress, operationSource);
  if (payer.kind === "different") found.push(t.result.differentPayer(payer.payer));
  if (view.unshownItems !== undefined) found.push(t.result.unshown(view.unshownItems));
  if (view.unshownMembers !== undefined && view.unshownMembers > 0) found.push(t.result.unshownMembers(view.unshownMembers));
  for (const line of view.fields) {
    const issued = issuedAmount(line);
    const known = issued && issued.domain === undefined ? sameCode(issued.code) : undefined;
    if (issued && known?.home_domain) found.push(t.result.otherIssuer(issued.code, known.home_domain));
  }
  const unverified = view.fields.filter((line) => line.unverified).map((line) => valueText(line, pack));
  if (unverified.length > 0) found.push(t.result.unverified([...new Set(unverified)].join(", ")));
  if (view.fields.some((line) => line.tokenFailed)) found.push(t.result.tokenFailed);
  if (view.fields.some((line) => line.unscaled && !line.tokenFailed)) found.push(t.result.unscaled);
  const unlabelledParams = view.omitted - (view.outsideFields ?? 0);
  if (unlabelledParams > 0) found.push(t.result.omitted(unlabelledParams));
  return [...new Set(found)];
}

/** The described values. They always name the asset, also when no label does. */
export function visibleFields(view: Extract<InvocationView, { described: true }>): Line[] {
  if (view.assetLabel === undefined) return view.fields;
  const hasAsset = view.fields.some((line) => line.label === "Asset" || issuedAmount(line) !== null);
  return hasAsset ? view.fields : [...view.fields, { label: "Asset", value: view.assetLabel }];
}

/** Operations that can give away an account. */
const DANGER = new Set(["accountMerge", "setOptions"]);

/** The title and the caution of an operation that Readback does not explain. */
export function otherOperation({ type }: Pick<OperationView, "type">, t: Messages): { title: string; caution: string } {
  const title = type === "invokeHostFunction" ? t.result.upload : own(t.result.operation, type) ?? `${t.result.otherOperation} ${type}`;
  return { title, caution: DANGER.has(type) ? t.result.danger : t.result.unexplained };
}
