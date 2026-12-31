import { useSyncExternalStore } from "react";

const never = (): (() => void) => () => {};

/**
 * False in the HTML from the server, and true when the code of the page is active. Before that, the page loses each
 * click and each selection, so a control must stay disabled.
 */
export function useActive(): boolean {
  return useSyncExternalStore(never, () => true, () => false);
}
