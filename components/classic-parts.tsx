import type { ReactNode } from "react";
import type { AssetView, ClassicAmount } from "stellar-readback";
import { sameCode, tokenForAsset } from "@/lib/labels";
import type { Messages } from "@/lib/messages";
import { shorten } from "@/lib/present";

export interface OperationParts { sentence: string; rows: FieldRow[]; cautions: string[] }

export interface FieldRow {
  label: string;
  value: ReactNode;
  wide?: boolean;
}

export function assetShort(asset: AssetView): string {
  if (asset.kind === "native") return "XLM";
  const domain = tokenForAsset(`${asset.code}:${asset.issuer}`)?.home_domain;
  return domain === undefined ? `${asset.code} (${shorten(asset.issuer)})` : asset.code;
}

export function AssetDetail({ asset, t }: { asset: AssetView; t: Messages }) {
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

export function issuerCaution(asset: AssetView, t: Messages): string | null {
  if (asset.kind !== "issued") return null;
  if (tokenForAsset(`${asset.code}:${asset.issuer}`)?.home_domain !== undefined) return null;
  const known = sameCode(asset.code);
  return known?.home_domain ? t.result.otherIssuer(asset.code, known.home_domain) : null;
}

export const amountShort = (amount: ClassicAmount): string => `${amount.formatted} ${assetShort(amount.asset)}`;

export function AmountDetail({ amount, t }: { amount: ClassicAmount; t: Messages }) {
  return <>{amount.formatted} <AssetDetail asset={amount.asset} t={t} /></>;
}
