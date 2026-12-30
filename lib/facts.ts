// Scaffold for WEB-23. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m3-reviews-quality-and-browsers
// What belongs here: facts about extreme values. A fact is not advice. The CLI uses the same rules (CLI-19).

import type { Line } from "stellar-readback";

export type Fact = "zero" | "no_practical_limit" | "in_the_past";

/** What the page knows about the present. */
export interface Now {
  /** Milliseconds since 1970, from the clock of the computer. It can be incorrect. */
  time: number;
  /** Open question: this needs one more request to the RPC server. An example has no network, so it is null. */
  ledger: number | null;
}

/**
 * Planned function.
 *
 * Open questions:
 * - `Line` has only text. "The largest value of its type" needs the type or the number. Must core give it?
 * - "A minimum of 0" needs the meaning of the field. The label is only text. Is the format sufficient?
 */
export type FindFacts = (line: Line, now: Now) => Fact[];
