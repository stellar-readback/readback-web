import { useContext } from "react";
import type { SignerKeyView, TransactionConditions } from "stellar-readback";
import { ledgerValue, memoRow, sequenceValue, timeIsOver, timeValue } from "@/lib/conditions";
import { ReadTime } from "@/lib/facts";
import type { Messages } from "@/lib/messages";
import { useSettings } from "@/lib/settings";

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
  const isOver = timeIsOver(conditions, now);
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
