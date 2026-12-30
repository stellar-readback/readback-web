// Scaffold for WEB-1 and WEB-7. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m1-correct-and-honest-results
// What belongs here: what a review permits the page to say about a contract. The main call and the permission list use it.
// `Labels` in `components/Call.tsx` names the project for each contract with the same code now.

import type { Review } from "./labels.ts";

export type LabelSource =
  /** The contract ID is in the review. The page can name the project. */
  | { kind: "listed"; review: Review }
  /** The same code in a different contract. The page must not say that this contract belongs to the project. */
  | { kind: "same_code"; review: Review };

/** Planned function. The CLI has the same rule (CLI-10). */
export type FindLabelSource = (contractId: string, review: Review) => LabelSource;
