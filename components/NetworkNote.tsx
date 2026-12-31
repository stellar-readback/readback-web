import type { NetworkId } from "@/lib/networks";
import { useSettings } from "@/lib/settings";

export interface NetworkNoteProps {
  /** The network that the page used for this result. */
  network: NetworkId;
  /** The reader chose the network, and nothing in the pasted text confirms it. False for a transaction that this network has. */
  chosen?: boolean;
}

export function NetworkNote({ network, chosen = false }: NetworkNoteProps) {
  const { t } = useSettings();
  return (
    <>
      <p className="account">{t.result.network(t.networks[network])}</p>
      {chosen && <p className="account">{t.result.networkChoice}</p>}
    </>
  );
}
