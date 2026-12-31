import type {
  AssetView, CreatePassiveSellOfferView, ManageBuyOfferView, ManageSellOfferView, PathPaymentStrictReceiveView, PathPaymentStrictSendView,
} from "stellar-readback";
import type { Messages } from "@/lib/messages";
import { shorten } from "@/lib/present";
import { AmountDetail, amountShort, AssetDetail, assetShort, type FieldRow, issuerCaution, type OperationParts } from "./classic-parts";

type PathPayment = PathPaymentStrictSendView | PathPaymentStrictReceiveView;
type Offer = ManageSellOfferView | ManageBuyOfferView | CreatePassiveSellOfferView;

/** The largest amount that the ledger can hold. */
const LARGEST_UNITS = "9223372036854775807";

const issuerCautions = (assets: AssetView[], t: Messages): string[] =>
  [...new Set(assets.map((asset) => issuerCaution(asset, t)).filter((text) => text !== null))];

export function pathPaymentParts(op: PathPayment, t: Messages): OperationParts {
  const c = t.result.classic;
  const x = c.exchange;
  const isSend = op.kind === "pathPaymentStrictSend";
  const pays = isSend ? op.send : op.sendMax;
  const gets = isSend ? op.receiveMin : op.receive;
  const receiver = op.to.address === op.from.address ? null : shorten(op.to.address);
  const rows: FieldRow[] = [
    { label: c.from, value: <code>{op.from.address}</code>, wide: true },
    { label: c.to, value: <code>{op.to.address}</code>, wide: true },
    { label: isSend ? x.send : x.sendMax, value: <AmountDetail amount={pays} t={t} />, wide: pays.asset.kind === "issued" },
    { label: isSend ? x.receiveMin : x.receive, value: <AmountDetail amount={gets} t={t} />, wide: gets.asset.kind === "issued" },
  ];
  if (op.path.length > 0) rows.push({ label: x.path, value: op.path.map(assetShort).join(" → "), wide: true });
  return {
    sentence: (isSend ? x.strictSend : x.strictReceive)(amountShort(pays), amountShort(gets), receiver),
    rows,
    cautions: [
      ...(pays.units === LARGEST_UNITS ? [t.result.facts.no_practical_limit] : []),
      ...issuerCautions([pays.asset, gets.asset], t),
    ],
  };
}

export function offerParts(op: Offer, t: Messages): OperationParts {
  const c = t.result.classic;
  const x = c.exchange;
  const selling = assetShort(op.selling);
  const buying = assetShort(op.buying);
  const rows: FieldRow[] = [{ label: c.account, value: <code>{op.account.address}</code>, wide: true }];
  if (op.offerId !== null) rows.push({ label: x.offerId, value: op.offerId });
  const isBuy = op.kind === "manageBuyOffer";
  const amount = op.amount === null ? null : <AmountDetail amount={op.amount} t={t} />;
  rows.push(
    { label: x.selling, value: (isBuy ? null : amount) ?? <AssetDetail asset={op.selling} t={t} />, wide: op.selling.kind === "issued" },
    { label: x.buying, value: (isBuy ? amount : null) ?? <AssetDetail asset={op.buying} t={t} />, wide: op.buying.kind === "issued" },
  );
  if (op.action === "delete") return { sentence: x.remove(op.offerId, selling, buying), rows, cautions: [] };
  const [unit, other] = isBuy ? [buying, selling] : [selling, buying];
  rows.push({ label: x.priceLabel, value: x.price(`${op.price.formatted} ${other}`, unit, op.price.exact), wide: true });
  const text = amountShort(op.amount);
  return {
    sentence: op.action === "create"
      ? (isBuy ? x.buy : x.sell)(text, other)
      : (isBuy ? x.updateBuy : x.updateSell)(op.offerId, text, other),
    rows,
    cautions: [x.open, ...issuerCautions([op.selling, op.buying], t)],
  };
}
