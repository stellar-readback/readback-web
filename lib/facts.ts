import { createContext } from "react";
import type { Line } from "stellar-readback";

/** A fact about a value. It is not advice. `readback-cli/src/cautions.ts` has the same rules. */
export type Fact = "zero" | "no_practical_limit" | "in_the_past";

/** Fact about an end ledger compared with the latest ledger (~5 seconds per ledger). */
export type LedgerFact =
  | { kind: "past" }
  | { kind: "approx"; seconds: number };

/**
 * Milliseconds since 1970, from the clock of the computer, when the page read the text. It is null for an example
 * and for a transaction that already ran, because their times are always in the past.
 */
export const ReadTime = createContext<number | null>(null);

/** Latest ledger sequence from the RPC server when the page read a live transaction. Null for past transactions and examples. */
export const ReadLedger = createContext<number | null>(null);

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
const UNSIGNED_INT = /^\d+$/;
const LEDGER_LABEL = "Expires (ledger)";
const SECONDS_PER_LEDGER = 5;

export function findFacts(line: Line, now: number | null): Fact[] {
  const found: Fact[] = [];
  if (line.extreme === "zero") found.push("zero");
  if (line.extreme === "largest") found.push("no_practical_limit");
  if (now !== null && !line.unverified && TIME.test(line.value) && Date.parse(line.value) < now) found.push("in_the_past");
  return found;
}

/** Classifies an end ledger relative to `latestLedger`. Returns null when `latestLedger` is unknown. */
export function findLedgerFact(ledger: number, latestLedger: number | null): LedgerFact | null {
  if (latestLedger === null || !Number.isInteger(ledger) || ledger < 0) return null;
  if (ledger <= latestLedger) return { kind: "past" };
  return { kind: "approx", seconds: (ledger - latestLedger) * SECONDS_PER_LEDGER };
}

/** Returns true when a described field represents an end ledger number. */
export function isEndLedgerLine(line: Line): boolean {
  return line.label === LEDGER_LABEL && UNSIGNED_INT.test(line.value);
}
