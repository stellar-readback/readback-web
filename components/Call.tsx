import { useContext, useId } from "react";
import type { AuthEntryView, AuthNodeView, DelegateView, InvocationView, Line } from "stellar-readback";
import { findFacts, findLedgerFact, isEndLedgerLine, ReadLedger, ReadTime } from "@/lib/facts";
import { type LabelSource, labelSource } from "@/lib/label-source";
import type { Review } from "@/lib/labels";
import { gaps, issuedAmount, labelText, sentence, valueText } from "@/lib/present";
import { useSettings } from "@/lib/settings";
import { NotesAhead } from "./NotesAhead";

const isLong = (value: string): boolean => /\S{24}/.test(value) || /^[{["]/.test(value);

function Value({ line }: { line: Line }) {
  const { t, pack } = useSettings();
  const issued = issuedAmount(line);
  if (issued) {
    return (
      <>
        {issued.amount} {issued.code}
        <span className="aside">
          {issued.domain ? t.result.issuer(issued.domain) : t.result.issuedBy} <code>{issued.issuer}</code>
        </span>
      </>
    );
  }
  return isLong(line.value) ? <code>{line.value}</code> : <>{valueText(line, pack)}</>;
}

function Facts({ line }: { line: Line }) {
  const { t } = useSettings();
  const now = useContext(ReadTime);
  const latestLedger = useContext(ReadLedger);
  const ledgerFact = isEndLedgerLine(line) ? findLedgerFact(Number(line.value), latestLedger) : null;
  return (
    <>
      {findFacts(line, now).map((fact) => <span key={fact} className="aside">{t.result.facts[fact]}</span>)}
      {ledgerFact && (
        <span className="aside">
          {ledgerFact.kind === "past" ? t.result.ledgerFact.past : t.result.ledgerFact.approx(ledgerFact.seconds)}
        </span>
      )}
    </>
  );
}

export function Lines({ lines, translate = false }: { lines: Line[]; translate?: boolean }) {
  const { pack } = useSettings();
  return (
    <dl className="lines">
      {lines.map((line, index) => (
        <div key={index} className={isLong(line.value) ? "wide" : undefined}>
          <dt>{translate ? labelText(line.label, pack) : line.label}</dt>
          <dd>{translate ? <><Value line={line} /><Facts line={line} /></> : <code>{line.value}</code>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Raw({ view, open = false }: { view: Pick<InvocationView, "raw"> & Partial<InvocationView>; open?: boolean }) {
  const { t } = useSettings();
  const head: Line[] = [
    ...(view.contract === undefined ? [] : [{ label: t.result.contract, value: view.contract }]),
    ...(view.assetLabel === undefined ? [] : [{ label: t.result.asset, value: view.assetLabel }]),
    ...(view.functionName === undefined ? [] : [{ label: t.result.function, value: view.functionName }]),
  ];
  return (
    <details className="raw" open={open}>
      <summary>
        {t.result.raw}
        {view.functionName !== undefined && <span className="visually-hidden">{view.functionName}</span>}
      </summary>
      <p>{t.result.rawLead}</p>
      <Lines lines={[...head, ...view.raw]} />
      {view.raw.length === 0 && <p>{t.result.noArguments}</p>}
    </details>
  );
}

function Origin({ source }: { source: LabelSource }) {
  const { t } = useSettings();
  if (source.kind === "same_code") {
    return <p className="origin">{t.result.labelsSameCode} {source.status === "draft" && t.result.draft}</p>;
  }
  const { review } = source;
  return (
    <p className="origin">
      {t.result.labels(review.name)} {review.status === "draft" && t.result.draft}{" "}
      {review.source.url && <a href={review.source.url} rel="noreferrer" target="_blank">{t.result.source}</a>}
    </p>
  );
}

function visibleFields(view: Extract<InvocationView, { described: true }>): Line[] {
  if (view.assetLabel === undefined) return view.fields;
  const hasAsset = view.fields.some((line) => line.label === "Asset" || issuedAmount(line) !== null);
  return hasAsset ? view.fields : [...view.fields, { label: "Asset", value: view.assetLabel }];
}

export function Strip({
  view, step, review, operationSource,
}: { view: InvocationView; step?: string; review?: Review; operationSource?: string }) {
  const { t, pack } = useSettings();
  const name = useId();
  const source = view.described && review ? labelSource(view.contract, review) : undefined;
  const unknown = gaps(view, t, pack, source, operationSource);
  return (
    <article className="strip" aria-labelledby={name} data-described={view.described}>
      <div className="holder">
        <strong>{view.described ? t.result.explained : t.result.notExplained}</strong>
        {step && <span>{step}</span>}
      </div>
      <div className="paper">
        <h3 id={name} className="sentence" data-testid="sentence">{sentence(view, pack)}</h3>
        {view.described && <NotesAhead count={unknown.length} />}
        {view.described && <Lines lines={visibleFields(view)} translate />}
        <section className="gaps">
          <h3>{t.result.unknownTitle}</h3>
          {unknown.length === 0 ? <p>{t.result.allKnown}</p> : <ul>{unknown.map((text) => <li key={text}>{text}</li>)}</ul>}
          {source && <Origin source={source} />}
        </section>
      </div>
    </article>
  );
}

function Node({ node, sources }: { node: AuthNodeView; sources?: ReadonlyMap<string, Review> }) {
  const { t, pack } = useSettings();
  const { invocation } = node;
  const isCall = !("kind" in invocation);
  const review = isCall && invocation.described ? sources?.get(invocation.contract) : undefined;
  const source = isCall && invocation.described && review ? labelSource(invocation.contract, review) : undefined;
  const unknown = isCall ? gaps(invocation, t, pack, source) : [];
  return (
    <li>
      <div className="node" data-described={isCall && invocation.described}>
        <h4 className="node-sentence">{isCall ? sentence(invocation, pack) : t.result.creation}</h4>
        {isCall && invocation.described && <NotesAhead count={unknown.length} />}
        {isCall && invocation.described && <Lines lines={visibleFields(invocation)} translate />}
        {unknown.map((text) => <p key={text}>{text}</p>)}
        {source && <Origin source={source} />}
        <Raw view={invocation} />
      </div>
      {node.children.length > 0 && (
        <>
          <p className="below">{t.result.below}</p>
          <ul>{node.children.map((child, index) => <Node key={index} node={child} sources={sources} />)}</ul>
        </>
      )}
    </li>
  );
}

function Delegates({ delegates }: { delegates: DelegateView[] }) {
  const { t } = useSettings();
  if (delegates.length === 0) return null;
  return (
    <ul className="delegates">
      {delegates.map((delegate, index) => (
        <li key={index}>
          <p>{t.result.delegates} <code>{delegate.address}</code></p>
          {delegate.delegates.length > 0 && <Delegates delegates={delegate.delegates} />}
        </li>
      ))}
    </ul>
  );
}

export function Permissions({ entries, sources }: { entries: AuthEntryView[]; sources?: ReadonlyMap<string, Review> }) {
  const { t } = useSettings();
  const latestLedger = useContext(ReadLedger);
  return (
    <section className="permissions">
      <h3>{t.result.permissions}</h3>
      {entries.length === 0 ? <p>{t.result.noPermissions}</p> : <p>{t.result.permissionsLead}</p>}
      {entries.map((entry, index) => {
        const ledgerFact = entry.expirationLedger === null ? null : findLedgerFact(entry.expirationLedger, latestLedger);
        return (
          <div key={index} className="entry">
            <p>{t.result.by} {entry.authorizer ? <code>{entry.authorizer}</code> : t.result.unnamed}</p>
            {entry.delegates && entry.delegates.length > 0 && <Delegates delegates={entry.delegates} />}
            {entry.expirationLedger !== null && (
              <p>
                {t.result.expires(entry.expirationLedger)}
                {ledgerFact && (
                  <span className="aside">
                    {ledgerFact.kind === "past" ? t.result.ledgerFact.past : t.result.ledgerFact.approx(ledgerFact.seconds)}
                  </span>
                )}
              </p>
            )}
            {entry.addressNotSigned && <p>{t.result.oldType}</p>}
            <ul className="tree"><Node node={entry.root} sources={sources} /></ul>
          </div>
        );
      })}
    </section>
  );
}
