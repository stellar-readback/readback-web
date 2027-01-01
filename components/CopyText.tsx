import { useState } from "react";
import type { Reading } from "@/lib/reader";
import { useSettings } from "@/lib/settings";
import { formatPlainText } from "./plain-text";

/** Copies the explanation as text. A browser can refuse the clipboard, so the page also says when it fails. */
export function CopyText({ reading }: { reading: Reading }) {
  const { locale, t } = useSettings();
  const [last, setLast] = useState<{ reading: Reading; done: boolean } | null>(null);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(formatPlainText(reading, locale));
      setLast({ reading, done: true });
    } catch {
      setLast({ reading, done: false });
    }
  };
  return (
    <div className="actions">
      <button type="button" onClick={() => { setLast(null); void copy(); }}>{t.result.copy}</button>
      <span role="status">{last?.reading === reading && (last.done ? t.result.copied : t.result.copyFailed)}</span>
    </div>
  );
}
