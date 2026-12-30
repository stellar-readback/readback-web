// Scaffold for WEB-8. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m1-correct-and-honest-results
// What belongs here: the name of the network in a result.
// The network must come from the reading, not from the settings, because a person can change the settings later.
// Thus `Reading` in `lib/reader.ts` needs a new key first. An example always has mainnet.

import type { NetworkId } from "@/lib/networks";

export interface NetworkNoteProps {
  /** The network that the page used for this result. */
  network: NetworkId;
}
