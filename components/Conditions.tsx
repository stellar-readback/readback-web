// Scaffold for WEB-10. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m2-complete-reading
// What belongs here: the fee, the memo and the limits, near the sentence. It must fit on a page of 320 px.
// The data comes from core (CORE-14). There is no copy of its type here, because core does not export it yet.

import type { Line } from "stellar-readback";

export interface ConditionsProps {
  fee: Line[];
  /** Null means "no memo". The page must say it clearly, because an exchange can need one. */
  memo: Line | null;
  /** Null means "no time limit". The page must say it. */
  time: Line[] | null;
  /** Ledger limits, sequence rules and extra signers. Empty if the transaction has none. */
  other: Line[];
}
