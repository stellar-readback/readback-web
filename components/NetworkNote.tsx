import type { NetworkId } from "@/lib/networks";
import { useSettings } from "@/lib/settings";

export interface NetworkNoteProps {
  /** The network that the page used for this result. */
  network: NetworkId;
}

export function NetworkNote({ network }: NetworkNoteProps) {
  const { t } = useSettings();
  return <p className="account">{t.result.network(t.networks[network])}</p>;
}
