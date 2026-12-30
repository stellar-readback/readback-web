import { useContext } from "react";
import type { MemoView, SignerKeyView, TransactionConditions } from "stellar-readback";
import { ReadTime } from "@/lib/facts";
import type { Locale, Messages } from "@/lib/messages";
import { useSettings } from "@/lib/settings";

const MAX_DATE_SECONDS = 8_640_000_000_000n;

function formatEpochSeconds(seconds: string, locale: Locale): string {
  try {
    const value = BigInt(seconds);
    if (value >= -MAX_DATE_SECONDS && value <= MAX_DATE_SECONDS) {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: "long",
        timeStyle: "long",
        timeZone: "UTC",
      }).format(new Date(Number(value) * 1000));
    }
  } catch {
    // Fall back to the exact decimal string if out of Date range.
  }
  return `${seconds} s`;
}

function memoRow(memo: MemoView, c: Messages["result"]["conditions"]): { label: string; value: string; code: boolean } {
  switch (memo.kind) {
    case "none":
      return { label: c.memo, value: c.noMemo, code: false };
    case "text":
      return { label: c.memoText, value: memo.text, code: false };
    case "id":
      return { label: c.memoId, value: memo.id, code: true };
    case "hash":
      return { label: c.memoHash, value: memo.hash, code: true };
    case "return":
      return { label: c.memoReturn, value: memo.hash, code: true };
  }
}

function timeValue(conditions: TransactionConditions, c: Messages["result"]["conditions"], locale: Locale): string {
  const { notBefore, notAfter } = conditions.time;
  if (notBefore === null && notAfter === null) return c.noTimeLimit;
  const from = notBefore === null ? null : formatEpochSeconds(notBefore, locale);
  const to = notAfter === null ? null : formatEpochSeconds(notAfter, locale);
  if (from !== null && to !== null) return c.timeRange(from, to);
  if (from !== null) return c.notBefore(from);
  return c.notAfter(to ?? "");
}

function ledgerValue(conditions: TransactionConditions, c: Messages["result"]["conditions"]): string | null {
  const { first, before } = conditions.ledgers;
  if (first === null && before === null) return null;
  if (first !== null && before !== null) return c.ledgerRange(first, before);
  if (first !== null) return c.ledgerFirst(first);
  return c.ledgerBefore(before ?? 0);
}

function sequenceValue(conditions: TransactionConditions, c: Messages["result"]["conditions"]): string | null {
  const { minimum, minimumAge, minimumLedgerGap } = conditions.sequence;
  const parts: string[] = [];
  if (minimum !== null) parts.push(c.minSequence(minimum));
  if (minimumAge !== "0") parts.push(c.minAge(minimumAge));
  if (minimumLedgerGap > 0) parts.push(c.minLedgerGap(minimumLedgerGap));
  return parts.length > 0 ? parts.join(" · ") : null;
}

function SignerItem({ signer, c }: { signer: SignerKeyView; c: Messages["result"]["conditions"] }) {
  return (
    <li>
      {c.signerKind[signer.kind]}: <code>{signer.address}</code>
      {signer.kind === "signed_payload" && (
        <span className="aside">
          <code>{signer.account}</code> · <code>{signer.payload}</code>
        </span>
      )}
    </li>
  );
}

export function Conditions({ conditions }: { conditions: TransactionConditions }) {
  const { t, locale } = useSettings();
  const now = useContext(ReadTime);
  const isOver = now !== null && conditions.time.notAfter !== null && BigInt(conditions.time.notAfter) * 1000n < BigInt(now);
  const c = t.result.conditions;
  const { fee, memo, extraSigners } = conditions;
  const memoEntry = memoRow(memo, c);
  const ledgers = ledgerValue(conditions, c);
  const sequence = sequenceValue(conditions, c);

  return (
    <section className="conditions" aria-label={c.title}>
      <h3 className="visually-hidden">{c.title}</h3>
      <dl className="lines">
        <div>
          <dt>{c.fee}</dt>
          <dd>{fee.maximumXlm} XLM</dd>
        </div>
        {fee.innerXlm !== undefined && (
          <div>
            <dt>{c.innerFee}</dt>
            <dd>{fee.innerXlm} XLM</dd>
          </div>
        )}
        {fee.innerXlm !== undefined && (
          <div className="wide">
            <dt>{c.feePayer}</dt>
            <dd><code>{fee.payer}</code></dd>
          </div>
        )}
        <div className={memoEntry.code ? "wide" : undefined}>
          <dt>{memoEntry.label}</dt>
          <dd>{memoEntry.code ? <code>{memoEntry.value}</code> : memoEntry.value}</dd>
        </div>
        <div>
          <dt>{c.time}</dt>
          <dd>{timeValue(conditions, c, locale)}{isOver && <span className="aside">{t.result.facts.in_the_past}</span>}</dd>
        </div>
        {ledgers !== null && (
          <div>
            <dt>{c.ledgers}</dt>
            <dd>{ledgers}</dd>
          </div>
        )}
        {sequence !== null && (
          <div className="wide">
            <dt>{c.sequence}</dt>
            <dd>{sequence}</dd>
          </div>
        )}
        {extraSigners.length > 0 && (
          <div className="wide">
            <dt>{c.extraSigners}</dt>
            <dd>
              <ul>
                {extraSigners.map((signer, index) => <SignerItem key={index} signer={signer} c={c} />)}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
