// The explanation as text, for a person who asks somebody else. It must have each caution that the page shows,
// so it uses the functions of the page (`present.ts`, `facts.ts`, `conditions.ts`) and has no rules of its own.
import { type AuthEntryView, type AuthNodeView, type DelegateView, type InvocationView, type Line, type OperationView, toSentence } from "stellar-readback";
import { ledgerValue, memoRow, sequenceValue, timeIsOver, timeValue } from "@/lib/conditions";
import { findFacts, findLedgerFact, isEndLedgerLine } from "@/lib/facts";
import { type LabelSource, labelSource } from "@/lib/label-source";
import { packFor } from "@/lib/labels";
import { type Locale, MESSAGES, type Messages } from "@/lib/messages";
import { gaps, labelText, otherOperation, valueText, visibleFields } from "@/lib/present";
import type { Reading } from "@/lib/reader";
import { operationParts } from "./ClassicOperation";

interface Scope { reading: Reading; locale: Locale; t: Messages; now: number | null; latestLedger: number | null }

const indent = (lines: string[]): string[] => lines.map((line) => `  ${line}`);
const rawLines = (lines: Line[]): string[] => lines.map(({ label, value }) => `${label}: ${value}`);
const caution = (text: string, t: Messages): string => `${t.result.caution}: ${text}`;

function ledgerNote(ledger: number, { t, latestLedger }: Scope): string {
  const fact = findLedgerFact(ledger, latestLedger);
  if (!fact) return "";
  return ` (${fact.kind === "past" ? t.result.ledgerFact.past : t.result.ledgerFact.approx(fact.seconds)})`;
}

function fieldLine(line: Line, scope: Scope): string {
  const { t, locale, now } = scope;
  const pack = packFor(locale);
  const facts = findFacts(line, now).map((fact) => ` (${t.result.facts[fact]})`).join("");
  const ledger = isEndLedgerLine(line) ? ledgerNote(Number(line.value), scope) : "";
  return `${labelText(line.label, pack)}: ${valueText(line, pack)}${facts}${ledger}`;
}

function originLine(source: LabelSource, t: Messages): string {
  const text = source.kind === "listed" ? t.result.labels(source.review.name) : t.result.labelsSameCode;
  const status = source.kind === "listed" ? source.review.status : source.status;
  return status === "draft" ? `${text} ${t.result.draft}` : text;
}

function callLines(view: InvocationView, scope: Scope, operationSource?: string): string[] {
  const { t, locale, reading } = scope;
  const pack = packFor(locale);
  const review = view.described ? reading.sources.get(view.contract) : undefined;
  const source = review && labelSource(view.contract, review);
  return [
    `${view.described ? t.result.explained : t.result.notExplained}: ${toSentence(view, pack)}`,
    ...indent([
      `${t.result.contract}: ${view.contract}`,
      `${t.result.function}: ${view.functionName}`,
      ...(view.described ? visibleFields(view).map((line) => fieldLine(line, scope)) : rawLines(view.raw)),
      ...gaps(view, t, pack, source, operationSource).map((text) => caution(text, t)),
      ...(source ? [originLine(source, t)] : []),
    ]),
  ];
}

function nodeLines({ invocation, children }: AuthNodeView, scope: Scope): string[] {
  const own = "kind" in invocation ? [scope.t.result.creation, ...indent(rawLines(invocation.raw))] : callLines(invocation, scope);
  return [...own, ...indent(children.flatMap((child) => nodeLines(child, scope)))];
}

const delegateLines = (delegates: DelegateView[], t: Messages): string[] =>
  delegates.flatMap(({ address, delegates: next }) => [`${t.result.delegates} ${address}`, ...indent(delegateLines(next, t))]);

function entryLines(entry: AuthEntryView, scope: Scope): string[] {
  const { t } = scope;
  return [
    `${t.result.by} ${entry.authorizer ?? t.result.unnamed}`,
    ...indent([
      ...delegateLines(entry.delegates ?? [], t),
      ...(entry.expirationLedger === null ? [] : [`${t.result.expires(entry.expirationLedger)}${ledgerNote(entry.expirationLedger, scope)}`]),
      ...(entry.addressNotSigned ? [caution(t.result.oldType, t)] : []),
      ...nodeLines(entry.root, scope),
    ]),
  ];
}

function permissionLines(entries: AuthEntryView[], scope: Scope): string[] {
  const { t } = scope;
  return [`${t.result.permissions}:`, ...indent(entries.length === 0 ? [t.result.noPermissions] : entries.flatMap((entry) => entryLines(entry, scope)))];
}

function classicLines(operation: OperationView, t: Messages): string[] {
  const parts = operation.explanation ? operationParts(operation.explanation, t) : null;
  const other = otherOperation(operation, t);
  const cautions = parts ? parts.cautions : [other.caution];
  return [
    parts ? `${t.result.explained}: ${parts.sentence}` : `${t.result.notExplained}: ${other.title}`,
    ...indent([...rawLines(operation.raw ?? []), ...cautions.map((text) => caution(text, t))]),
  ];
}

function conditionLines({ reading, t, locale, now }: Scope): string[] {
  const conditions = reading.transaction?.conditions;
  if (!conditions) return [];
  const c = t.result.conditions;
  const memo = memoRow(conditions.memo, c);
  const ledgers = ledgerValue(conditions, c);
  const sequence = sequenceValue(conditions, c);
  return [
    `${c.fee}: ${conditions.fee.maximumXlm} XLM`,
    ...(conditions.fee.innerXlm === undefined ? [] : [`${c.innerFee}: ${conditions.fee.innerXlm} XLM`, `${c.feePayer}: ${conditions.fee.payer}`]),
    `${memo.label}: ${memo.value}`,
    `${c.time}: ${timeValue(conditions, c, locale)}${timeIsOver(conditions, now) ? ` (${t.result.facts.in_the_past})` : ""}`,
    ...(ledgers === null ? [] : [`${c.ledgers}: ${ledgers}`]),
    ...(sequence === null ? [] : [`${c.sequence}: ${sequence}`]),
    ...conditions.extraSigners.map((signer) =>
      `${c.extraSigners}: ${c.signerKind[signer.kind]}: ${signer.address}${signer.kind === "signed_payload" ? ` · ${signer.account} · ${signer.payload}` : ""}`),
  ];
}

/** The full explanation as text. The browser makes it. It is not stored or sent. */
export function formatPlainText(reading: Reading, locale: Locale): string {
  const t = MESSAGES[locale];
  const { transaction, entry, past, network, example } = reading;
  const scope: Scope = { reading, locale, t, now: reading.readAt ?? null, latestLedger: past ? null : reading.latestLedger ?? null };
  const lines = [
    ...(example ? [t.check.exampleNote] : []),
    ...(network ? [t.result.network(t.networks[network])] : []),
    ...(network && !past && !example ? [t.result.networkChoice] : []),
    ...(reading.networkError ? [caution(t.problems.network, t)] : []),
    ...(past ? [past.successful ? t.result.done(past.ledger) : t.result.failed(past.ledger)] : []),
  ];
  if (transaction) {
    lines.push(`${t.result.from} ${transaction.source}`);
    if (transaction.feeSource !== undefined) lines.push(`${t.result.feeFrom} ${transaction.feeSource}`);
    lines.push(...conditionLines(scope));
    for (const operation of transaction.operations) {
      const { invocation } = operation;
      lines.push("");
      if (transaction.operations.length > 1) lines.push(t.result.step(operation.index + 1, transaction.operations.length));
      if (operation.source !== null) lines.push(`${t.result.from} ${operation.source}`);
      lines.push(...(invocation ? callLines(invocation, scope, operation.source ?? transaction.source) : classicLines(operation, t)));
      if (invocation || operation.auth.length > 0) lines.push(...permissionLines(operation.auth, scope));
    }
  }
  if (entry) lines.push("", ...permissionLines([entry], scope));
  return [...lines, "", t.footer].join("\n");
}
