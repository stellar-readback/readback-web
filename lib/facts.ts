import { createContext } from "react";
import type { Line } from "stellar-readback";

/** A fact about a value. It is not advice. `readback-cli/src/cautions.ts` has the same rules. */
export type Fact = "zero" | "no_practical_limit" | "in_the_past";

/**
 * Milliseconds since 1970, from the clock of the computer, when the page read the text. It is null for an example
 * and for a transaction that already ran, because their times are always in the past.
 */
export const ReadTime = createContext<number | null>(null);

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;

export function findFacts(line: Line, now: number | null): Fact[] {
  const found: Fact[] = [];
  if (line.extreme === "zero") found.push("zero");
  if (line.extreme === "largest") found.push("no_practical_limit");
  if (now !== null && !line.unverified && TIME.test(line.value) && Date.parse(line.value) < now) found.push("in_the_past");
  return found;
}
