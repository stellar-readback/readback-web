import { type AuthEntryView, type AuthNodeView, type InvocationView, type OperationView, toSentence } from "stellar-readback";
import { operationParts } from "@/components/ClassicOperation";
import { PHRASES } from "./labels";
import { type Locale, MESSAGES } from "./messages";
import type { Reading } from "./reader";

function formatInvocationLines(
  view: InvocationView,
  locale: Locale,
  reading: Reading,
  indent: string,
): string[] {
  const t = MESSAGES[locale];
  const pack = PHRASES[locale] ?? PHRASES["en"];
  const lines: string[] = [];
  const sentence = pack ? toSentence(view, pack) : view.described ? view.intent : view.reasonText;
  lines.push(`${indent}${view.described ? t.result.explained : t.result.notExplained}: ${sentence}`);
  lines.push(`${indent}  ${t.result.contract}: ${view.contract}`);
  lines.push(`${indent}  ${t.result.function}: ${view.functionName}`);
  if (view.described) {
    for (const field of view.fields) {
      const label = pack?.labels[field.label] ?? field.label;
      lines.push(`${indent}  ${label}: ${field.value}`);
    }
    const review = reading.sources.get(view.contract);
    if (review) {
      lines.push(`${indent}  ${t.result.labels(review.name)}`);
      if (review.status === "draft") lines.push(`${indent}  ${t.result.draft}`);
    } else {
      lines.push(`${indent}  ${t.result.draft}`);
    }
    if (view.omitted > 0) lines.push(`${indent}  ${t.result.caution} ${t.result.omitted(view.omitted)}`);
    if ((view.unshownItems ?? 0) > 0) lines.push(`${indent}  ${t.result.caution} ${t.result.unshown(view.unshownItems ?? 0)}`);
    if ((view.unshownMembers ?? 0) > 0) lines.push(`${indent}  ${t.result.caution} ${t.result.unshownMembers(view.unshownMembers ?? 0)}`);
    const unverified = view.fields.filter((f) => f.unverified).map((f) => f.label);
    if (unverified.length > 0) lines.push(`${indent}  ${t.result.caution} ${t.result.unverified(unverified.join(", "))}`);
    if (view.fields.some((f) => f.unscaled)) lines.push(`${indent}  ${t.result.caution} ${t.result.unscaled}`);
    if (view.fields.some((f) => f.tokenFailed)) lines.push(`${indent}  ${t.result.caution} ${t.result.tokenFailed}`);
  } else {
    lines.push(`${indent}  ${t.result.caution} ${t.result.unexplained}`);
  }
  return lines;
}

function formatAuthNode(node: AuthNodeView, locale: Locale, reading: Reading, indent: string): string[] {
  const t = MESSAGES[locale];
  const lines: string[] = [];
  if ("kind" in node.invocation) {
    lines.push(`${indent}${t.result.creation}`);
  } else {
    lines.push(...formatInvocationLines(node.invocation, locale, reading, indent));
  }
  for (const child of node.children) {
    lines.push(...formatAuthNode(child, locale, reading, `${indent}  `));
  }
  return lines;
}

function formatAuthEntry(entry: AuthEntryView, locale: Locale, reading: Reading, indent: string): string[] {
  const t = MESSAGES[locale];
  const lines: string[] = [];
  lines.push(`${indent}${t.result.by} ${entry.authorizer ?? t.result.unnamed}`);
  if (entry.expirationLedger !== null) lines.push(`${indent}  ${t.result.expires(entry.expirationLedger)}`);
  if (entry.addressNotSigned) lines.push(`${indent}  ${t.result.caution} ${t.result.oldType}`);
  lines.push(...formatAuthNode(entry.root, locale, reading, `${indent}  `));
  return lines;
}

function formatClassicLines(operation: OperationView, locale: Locale): string[] {
  const t = MESSAGES[locale];
  const parts = operation.explanation ? operationParts(operation.explanation, t) : null;
  if (!parts) {
    const label = operation.type === "invokeHostFunction"
      ? t.result.upload
      : Object.hasOwn(t.result.operation, operation.type)
        ? (t.result.operation[operation.type] ?? operation.type)
        : `${t.result.otherOperation} ${operation.type}`;
    const lines = [`  ${t.result.notExplained}: ${label}`, `    ${t.result.caution} ${t.result.unexplained}`];
    for (const raw of operation.raw ?? []) lines.push(`    ${raw.label}: ${raw.value}`);
    return lines;
  }
  const lines = [`  ${t.result.explained}: ${parts.sentence}`];
  for (const raw of operation.raw ?? []) lines.push(`    ${raw.label}: ${raw.value}`);
  for (const caution of parts.cautions) lines.push(`    ${t.result.caution} ${caution}`);
  return lines;
}

/** Builds a plain-text copy of the full reading in the browser. Never stores or sends data. */
export function formatPlainText(reading: Reading, locale: Locale): string {
  const t = MESSAGES[locale];
  const lines: string[] = [];

  if (reading.network) {
    lines.push(t.result.network(t.networks[reading.network]));
  }
  if (reading.networkError) {
    lines.push(`${t.result.caution} ${t.problems.network}`);
  }
  if (reading.past) {
    lines.push(reading.past.successful ? t.result.done(reading.past.ledger) : t.result.failed(reading.past.ledger));
  }

  const { transaction, entry } = reading;
  if (transaction) {
    lines.push(`${t.result.from} ${transaction.source}`);
    if (transaction.feeSource !== undefined) lines.push(`${t.result.feeFrom} ${transaction.feeSource}`);
    if (transaction.conditions) {
      const c = transaction.conditions;
      lines.push(`${t.result.conditions.fee}: ${c.fee.maximumXlm} XLM`);
      if (c.fee.innerXlm !== undefined) lines.push(`${t.result.conditions.innerFee}: ${c.fee.innerXlm} XLM`);
      const memoText = c.memo.kind === "none"
        ? t.result.conditions.noMemo
        : c.memo.kind === "text"
          ? `${t.result.conditions.memoText}: ${c.memo.text}`
          : c.memo.kind === "id"
            ? `${t.result.conditions.memoId}: ${c.memo.id}`
            : `${c.memo.kind === "hash" ? t.result.conditions.memoHash : t.result.conditions.memoReturn}: ${c.memo.hash}`;
      lines.push(`${t.result.conditions.memo}: ${memoText}`);
      const { notBefore, notAfter } = c.time;
      if (notBefore === null && notAfter === null) {
        lines.push(`${t.result.conditions.time}: ${t.result.conditions.noTimeLimit}`);
      } else {
        const range = notBefore !== null && notAfter !== null
          ? t.result.conditions.timeRange(notBefore, notAfter)
          : notBefore !== null
            ? t.result.conditions.notBefore(notBefore)
            : t.result.conditions.notAfter(notAfter ?? "");
        lines.push(`${t.result.conditions.time}: ${range}`);
      }
      if (c.extraSigners.length > 0) {
        lines.push(`${t.result.conditions.extraSigners}: ${c.extraSigners.map((s) => s.address).join(", ")}`);
      }
    }
    for (const op of transaction.operations) {
      const header = transaction.operations.length > 1
        ? `${t.result.step(op.index + 1, transaction.operations.length)} (${op.type})`
        : op.type;
      lines.push("", header);
      if (op.source !== null) lines.push(`  ${t.result.from} ${op.source}`);
      if (op.invocation) {
        lines.push(...formatInvocationLines(op.invocation, locale, reading, "  "));
      } else {
        lines.push(...formatClassicLines(op, locale));
      }
      if (op.auth.length > 0) {
        lines.push(`  ${t.result.permissions}:`);
        for (const authEntry of op.auth) {
          lines.push(...formatAuthEntry(authEntry, locale, reading, "    "));
        }
      }
    }
  }
  if (entry) {
    lines.push(`${t.result.permissions}:`);
    lines.push(...formatAuthEntry(entry, locale, reading, "  "));
  }

  lines.push("", t.footer);
  return lines.join("\n");
}
