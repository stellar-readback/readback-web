// Scaffold for WEB-11. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m2-complete-reading
// What belongs here: one explained classic operation. `OtherOperation` in `components/Result.tsx` stays for operations with no explanation.
// The data comes from core (CORE-15 and CORE-16). There is no copy of its type here, because core does not export it yet.

import type { Line, OperationView } from "stellar-readback";

export interface ClassicOperationProps {
  /** For the type and the raw contents. */
  operation: OperationView;
  /** Open question: does core make the sentence with a phrase pack, or does the page make it? CORE-15 has the same question. */
  sentence: string;
  /** The accounts, the asset with its issuer, and the amount. */
  lines: Line[];
  /** True for an operation that can give away the account: `accountMerge` and `setOptions`. */
  danger: boolean;
  /** For example "Step 1 of 2". Not set for a transaction with one operation. */
  step?: string;
}
