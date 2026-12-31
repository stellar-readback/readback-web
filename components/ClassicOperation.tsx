import { type ReactNode, useId } from "react";
import type { AccountChange, AssetView, ExplainedOperation, TrustLimit } from "stellar-readback";
import { sameCode, tokenForAsset } from "@/lib/labels";
import type { Messages } from "@/lib/messages";
import { shorten } from "@/lib/present";
import { useSettings } from "@/lib/settings";
import { NotesAhead } from "./NotesAhead";

interface FieldRow {
  label: string;
  value: ReactNode;
  wide?: boolean;
}

function assetShort(asset: AssetView): string {
  if (asset.kind === "native") return "XLM";
  const domain = tokenForAsset(`${asset.code}:${asset.issuer}`)?.home_domain;
  return domain === undefined ? `${asset.code} (${shorten(asset.issuer)})` : asset.code;
}

function AssetDetail({ asset, t }: { asset: AssetView; t: Messages }) {
  if (asset.kind === "native") return <>XLM</>;
  const domain = tokenForAsset(`${asset.code}:${asset.issuer}`)?.home_domain;
  return (
    <>
      {asset.code}
      <span className="aside">
        {domain ? t.result.issuer(domain) : t.result.issuedBy} <code>{asset.issuer}</code>
      </span>
    </>
  );
}

function formatLimit(limit: TrustLimit, c: Messages["result"]["classic"]): string {
  switch (limit.kind) {
    case "remove":
      return c.limitRemove;
    case "maximum":
      return c.limitMax;
    case "units":
      return limit.formatted;
  }
}

function changeRow(change: AccountChange, t: Messages): FieldRow {
  const c = t.result.classic;
  switch (change.setting) {
    case "inflationDest":
      return { label: c.inflationDest, value: <code>{change.account}</code>, wide: true };
    case "setFlags":
      return { label: c.setFlags, value: change.flags.map((flag) => c.flags[flag]).join(", ") };
    case "clearFlags":
      return { label: c.clearFlags, value: change.flags.map((flag) => c.flags[flag]).join(", ") };
    case "masterWeight":
      return { label: c.masterWeight, value: String(change.weight) };
    case "lowThreshold":
      return { label: c.lowThreshold, value: String(change.weight) };
    case "medThreshold":
      return { label: c.medThreshold, value: String(change.weight) };
    case "highThreshold":
      return { label: c.highThreshold, value: String(change.weight) };
    case "homeDomain":
      return { label: c.homeDomain, value: change.domain === "" ? c.homeDomainClear : change.domain };
    case "signer":
      return {
        label: change.weight === 0 ? c.signerRemove : c.signerAdd,
        wide: true,
        value: (
          <>
            {t.result.conditions.signerKind[change.key.kind]}: <code>{change.key.address}</code>
            {change.weight > 0 && ` (${c.weight(change.weight)})`}
            {change.key.kind === "signed_payload" && (
              <span className="aside">
                <code>{change.key.account}</code> · <code>{change.key.payload}</code>
              </span>
            )}
          </>
        ),
      };
  }
}

function issuerCaution(asset: AssetView, t: Messages): string | null {
  if (asset.kind !== "issued") return null;
  if (tokenForAsset(`${asset.code}:${asset.issuer}`)?.home_domain !== undefined) return null;
  const known = sameCode(asset.code);
  return known?.home_domain ? t.result.otherIssuer(asset.code, known.home_domain) : null;
}

function buildView(explanation: ExplainedOperation, t: Messages): { sentence: string; rows: FieldRow[]; cautions: string[] } {
  const c = t.result.classic;
  switch (explanation.kind) {
    case "payment": {
      const amountShort = `${explanation.amount.formatted} ${assetShort(explanation.amount.asset)}`;
      const caution = issuerCaution(explanation.amount.asset, t);
      return {
        sentence: c.payment(amountShort, shorten(explanation.to.address)),
        rows: [
          { label: c.from, value: <code>{explanation.from.address}</code>, wide: true },
          { label: c.to, value: <code>{explanation.to.address}</code>, wide: true },
          {
            label: c.amount,
            value: (
              <>
                {explanation.amount.formatted} <AssetDetail asset={explanation.amount.asset} t={t} />
              </>
            ),
            wide: explanation.amount.asset.kind === "issued",
          },
        ],
        cautions: caution === null ? [] : [caution],
      };
    }
    case "createAccount":
      return {
        sentence: c.createAccount(`${explanation.startingBalance.formatted} XLM`, shorten(explanation.newAccount)),
        rows: [
          { label: c.funder, value: <code>{explanation.from.address}</code>, wide: true },
          { label: c.newAccount, value: <code>{explanation.newAccount}</code>, wide: true },
          { label: c.startingBalance, value: `${explanation.startingBalance.formatted} XLM` },
        ],
        cautions: [],
      };
    case "changeTrust": {
      if (explanation.line.kind === "asset") {
        const asset = explanation.line.asset;
        const short = assetShort(asset);
        const sentence = explanation.limit.kind === "remove"
          ? c.trustRemove(short)
          : explanation.limit.kind === "maximum"
            ? c.trustAddMax(short)
            : c.trustAdd(short, explanation.limit.formatted);
        const caution = issuerCaution(asset, t);
        return {
          sentence,
          rows: [
            { label: c.account, value: <code>{explanation.account.address}</code>, wide: true },
            { label: t.result.asset, value: <AssetDetail asset={asset} t={t} />, wide: true },
            { label: c.limit, value: formatLimit(explanation.limit, c) },
          ],
          cautions: caution === null ? [] : [caution],
        };
      }
      const { poolId, assets, feeBasisPoints } = explanation.line;
      const [assetA, assetB] = assets;
      const pair = `${assetShort(assetA)} / ${assetShort(assetB)}`;
      const sentence = explanation.limit.kind === "remove"
        ? c.trustPoolRemove(pair)
        : explanation.limit.kind === "maximum"
          ? c.trustPoolAddMax(pair)
          : c.trustPoolAdd(pair, explanation.limit.formatted);
      const cautions = [issuerCaution(assetA, t), issuerCaution(assetB, t)].filter((item): item is string => item !== null);
      return {
        sentence,
        rows: [
          { label: c.account, value: <code>{explanation.account.address}</code>, wide: true },
          { label: c.poolId, value: <code>{poolId}</code>, wide: true },
          {
            label: c.poolAssets,
            wide: true,
            value: (
              <>
                <AssetDetail asset={assetA} t={t} />
                <br />
                <AssetDetail asset={assetB} t={t} />
              </>
            ),
          },
          { label: c.poolFee, value: `${(feeBasisPoints / 100).toFixed(2)}% (${feeBasisPoints} bps)` },
          { label: c.limit, value: formatLimit(explanation.limit, c) },
        ],
        cautions: [...new Set(cautions)],
      };
    }
    case "setOptions": {
      const changeRows = explanation.changes.length === 0
        ? [{ label: t.result.details, value: c.noChanges }]
        : explanation.changes.map((change) => changeRow(change, t));
      return {
        sentence: c.setOptions(shorten(explanation.account.address)),
        rows: [
          { label: c.account, value: <code>{explanation.account.address}</code>, wide: true },
          ...changeRows,
        ],
        cautions: [t.result.danger],
      };
    }
    case "accountMerge":
      return {
        sentence: c.accountMerge(shorten(explanation.closes.address), shorten(explanation.receives.address)),
        rows: [
          { label: c.closingAccount, value: <code>{explanation.closes.address}</code>, wide: true },
          { label: c.destination, value: <code>{explanation.receives.address}</code>, wide: true },
        ],
        cautions: [t.result.danger],
      };
  }
}

export function ClassicOperation({ explanation, step }: { explanation: ExplainedOperation; step?: string }) {
  const { t } = useSettings();
  const name = useId();
  const { sentence, rows, cautions } = buildView(explanation, t);
  return (
    <article className="strip" aria-labelledby={name} data-described="true">
      <div className="holder">
        <strong>{t.result.explained}</strong>
        {step && <span>{step}</span>}
      </div>
      <div className="paper">
        <h3 id={name} className="sentence" data-testid="sentence">{sentence}</h3>
        <NotesAhead count={cautions.length} />
        <dl className="lines">
          {rows.map((row, index) => (
            <div key={index} className={row.wide ? "wide" : undefined}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
        <section className="gaps">
          <h3>{t.result.unknownTitle}</h3>
          {cautions.length === 0
            ? <p>{t.result.allKnown}</p>
            : <ul>{cautions.map((text) => <li key={text}>{text}</li>)}</ul>}
        </section>
      </div>
    </article>
  );
}
