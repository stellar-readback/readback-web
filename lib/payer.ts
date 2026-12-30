// Scaffold for WEB-5. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m1-correct-and-honest-results
// What belongs here: the comparison of the account that approves with the source of the operation.
// It needs the address at `auth` from core (CORE-8). The text is in `lib/messages.ts`.

export type Payer =
  /** The address that approves is the source of the operation. */
  | { kind: "source" }
  | { kind: "different"; payer: string; source: string }
  /** The rule has no `auth`. Do not say who pays. */
  | { kind: "not_known" };

/**
 * Planned function. `authAddress` is undefined if the rule has no `auth`.
 *
 * Open question: a receiver that is not the source is normal in a transfer. The page does not know which label
 * means "receiver". Does the label file need a mark for this field? That changes the standard form.
 */
export type FindPayer = (authAddress: string | undefined, source: string) => Payer;
