import { useId, useState } from "react";
import type { OperationView } from "stellar-readback";
import { ReadLedger, ReadTime } from "@/lib/facts";
import { formatPlainText } from "@/lib/plain-text";
import type { Reading } from "@/lib/reader";
import { useSettings } from "@/lib/settings";
import { Permissions, Raw, Strip } from "./Call";
import { ClassicOperation, operationParts } from "./ClassicOperation";
import { Conditions } from "./Conditions";
import { NetworkNote } from "./NetworkNote";

/** Operations that can give away an account. */
const DANGER = new Set(["accountMerge", "setOptions"]);

function OtherOperation({ operation, step }: { operation: OperationView; step?: string }) {
  const { t } = useSettings();
  const name = useId();
  const { type } = operation;
  const text = type === "invokeHostFunction" ? t.result.upload
    : Object.hasOwn(t.result.operation, type) ? t.result.operation[type] : `${t.result.otherOperation} ${type}`;
  return (
    <article className="strip" aria-labelledby={name} data-described="false">
      <div className="holder"><strong>{t.result.notExplained}</strong>{step && <span>{step}</span>}</div>
      <div className="paper">
        <h3 id={name} className="sentence" data-testid="sentence">{text}</h3>
        <section className="gaps">
          <h3>{t.result.unknownTitle}</h3>
          <p>{DANGER.has(type) ? t.result.danger : t.result.unexplained}</p>
        </section>
      </div>
    </article>
  );
}

export function Result({ reading }: { reading: Reading }) {
  const { locale, t } = useSettings();
  const [copied, setCopied] = useState(false);
  const { transaction, entry, past, networkError, network, sources, example } = reading;
  const copyPlainText = async (): Promise<void> => {
    const text = formatPlainText(reading, locale);
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };
  return (
    <ReadTime value={reading.readAt ?? null}>
    <ReadLedger value={past ? null : (reading.latestLedger ?? null)}>
    <div className="result">
      <div className="actions">
        <button type="button" onClick={() => { void copyPlainText(); }}>{t.result.copy}</button>
        <span role="status" aria-live="polite">{copied ? t.result.copied : ""}</span>
      </div>
      {network && <NetworkNote network={network} chosen={!past && !example} />}
      {networkError && <p className="problem" role="alert">{t.problems.network}</p>}
      {past && <p className={past.successful ? "notice" : "notice failed"}>{past.successful ? t.result.done(past.ledger) : t.result.failed(past.ledger)}</p>}
      {transaction && (
        <>
          <p className="account">{t.result.from} <code>{transaction.source}</code></p>
          {transaction.feeSource !== undefined && <p className="account">{t.result.feeFrom} <code>{transaction.feeSource}</code></p>}
          {transaction.conditions && <Conditions conditions={transaction.conditions} />}
          <ol className="steps">
            {transaction.operations.map((operation) => {
              const step = transaction.operations.length > 1 ? t.result.step(operation.index + 1, transaction.operations.length) : undefined;
              const { invocation, explanation } = operation;
              const parts = explanation ? operationParts(explanation, t) : null;
              return (
                <li key={operation.index}>
                  {invocation
                    ? <Strip view={invocation} step={step} review={sources.get(invocation.contract)} operationSource={operation.source ?? transaction.source} />
                    : parts
                      ? <ClassicOperation parts={parts} step={step} />
                      : <OtherOperation operation={operation} step={step} />}
                  {operation.source !== null && <p className="account">{t.result.from} <code>{operation.source}</code></p>}
                  {(invocation || operation.auth.length > 0) && <Permissions entries={operation.auth} sources={sources} />}
                  {invocation
                    ? <Raw view={invocation} open={!invocation.described} />
                    : <Raw view={{ raw: operation.raw ?? [] }} open={!parts} />}
                </li>
              );
            })}
          </ol>
        </>
      )}
      {entry && <Permissions entries={[entry]} sources={sources} />}
    </div>
    </ReadLedger>
    </ReadTime>
  );
}
