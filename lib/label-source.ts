import type { Review } from "./labels.ts";

/** What a review permits the page to say about a contract. A label file is for the code, not for one contract. */
export type LabelSource =
  /** The contract ID is in the review. The page can name the project and link to its source code. */
  | { kind: "listed"; review: Review }
  /** The same code in a different contract. It has no name and no link, so that the page cannot connect the two. */
  | { kind: "same_code"; status: Review["status"] };

export const labelSource = (contractId: string, review: Review): LabelSource =>
  review.contracts.includes(contractId) ? { kind: "listed", review } : { kind: "same_code", status: review.status };
