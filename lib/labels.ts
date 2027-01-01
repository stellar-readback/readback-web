import type { DescriptorDocument, PhrasePack } from "stellar-readback";
import bundle from "@/data/labels.json" with { type: "json" };

export interface Review {
  name: string;
  contracts: string[];
  status: "draft" | "reviewed";
  source: { url: string | null; evidence: { note: string } };
}
export interface LabelFile { descriptor: DescriptorDocument; review: Review }
export interface Token { contract: string; symbol: string; asset?: string; home_domain?: string; source: string }

/** The label files, languages and tokens of readback-labels. `npm run labels` updates them. */
const data = bundle as unknown as {
  labels: Record<string, LabelFile>;
  phrases: Record<string, PhrasePack>;
  tokens: Token[];
};

export const LABELS = data.labels;
export const PHRASES = data.phrases;
export const tokenForAsset = (asset: string): Token | undefined => data.tokens.find((token) => token.asset === asset);
export const sameCode = (code: string): Token | undefined =>
  data.tokens.find((token) => token.symbol.toUpperCase() === code.toUpperCase());

/** The phrases of a language, or the English ones if that language has no file. */
export function packFor(locale: string): PhrasePack {
  const pack = PHRASES[locale] ?? PHRASES["en"];
  if (!pack) throw new Error("The English phrases are missing.");
  return pack;
}
