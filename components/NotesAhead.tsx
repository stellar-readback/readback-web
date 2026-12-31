import { useSettings } from "@/lib/settings";

/**
 * Tells a person who listens to the page that cautions come after the values.
 * A person who looks at the page sees them at once, so this text is not visible.
 */
export function NotesAhead({ count }: { count: number }) {
  const { t } = useSettings();
  return count === 0 ? null : <p className="visually-hidden">{t.result.notesAhead(count)}</p>;
}
