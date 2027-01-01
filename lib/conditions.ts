// The texts of the transaction conditions. The page and the copied text use the same ones.
import type { MemoView, TransactionConditions } from "stellar-readback";
import type { Locale, Messages } from "./messages.ts";

const MAX_DATE_SECONDS = 8_640_000_000_000n;

function formatEpochSeconds(seconds: string, locale: Locale): string {
  try {
    const value = BigInt(seconds);
    if (value >= -MAX_DATE_SECONDS && value <= MAX_DATE_SECONDS) {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: "long",
        timeStyle: "long",
        timeZone: "UTC",
      }).format(new Date(Number(value) * 1000));
    }
  } catch {
    // Fall back to the exact decimal string if out of Date range.
  }
  return `${seconds} s`;
}

export function memoRow(memo: MemoView, c: Messages["result"]["conditions"]): { label: string; value: string; code: boolean } {
  switch (memo.kind) {
    case "none":
      return { label: c.memo, value: c.noMemo, code: false };
    case "text":
      return { label: c.memoText, value: memo.text, code: false };
    case "id":
      return { label: c.memoId, value: memo.id, code: true };
    case "hash":
      return { label: c.memoHash, value: memo.hash, code: true };
    case "return":
      return { label: c.memoReturn, value: memo.hash, code: true };
  }
}

export function timeValue(conditions: TransactionConditions, c: Messages["result"]["conditions"], locale: Locale): string {
  const { notBefore, notAfter } = conditions.time;
  if (notBefore === null && notAfter === null) return c.noTimeLimit;
  const from = notBefore === null ? null : formatEpochSeconds(notBefore, locale);
  const to = notAfter === null ? null : formatEpochSeconds(notAfter, locale);
  if (from !== null && to !== null) return c.timeRange(from, to);
  if (from !== null) return c.notBefore(from);
  return c.notAfter(to ?? "");
}

export function ledgerValue(conditions: TransactionConditions, c: Messages["result"]["conditions"]): string | null {
  const { first, before } = conditions.ledgers;
  if (first === null && before === null) return null;
  if (first !== null && before !== null) return c.ledgerRange(first, before);
  if (first !== null) return c.ledgerFirst(first);
  return c.ledgerBefore(before ?? 0);
}

export function sequenceValue(conditions: TransactionConditions, c: Messages["result"]["conditions"]): string | null {
  const { minimum, minimumAge, minimumLedgerGap } = conditions.sequence;
  const parts: string[] = [];
  if (minimum !== null) parts.push(c.minSequence(minimum));
  if (minimumAge !== "0") parts.push(c.minAge(minimumAge));
  if (minimumLedgerGap > 0) parts.push(c.minLedgerGap(minimumLedgerGap));
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** True if the last permitted time is before `now`, the clock of the computer. */
export const timeIsOver = (conditions: TransactionConditions, now: number | null): boolean =>
  now !== null && conditions.time.notAfter !== null && BigInt(conditions.time.notAfter) * 1000n < BigInt(now);
