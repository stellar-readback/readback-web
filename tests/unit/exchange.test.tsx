// @vitest-environment jsdom
// Path payments and offers on the page, in 3 languages
import { cleanup, render, screen } from "@testing-library/react";
import { type ExplainedOperation, readTransaction } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { ALICE, BOB, context, envelope, type Json, paymentOp, USDC_ISSUER } from "../../../readback-core/tests/helpers/build.ts";
import { Strip } from "../../components/Call.tsx";
import { operationParts } from "../../components/ClassicOperation.tsx";
import { Result } from "../../components/Result.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import type { Reading } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";

const t = MESSAGES.en.result;
const LOCALES: [Locale][] = [["en"], ["es"], ["fr"]];
// Not the known issuer of USDC, so the page must say it.
const USDC: Json = { credit_alphanum4: { asset_code: "USDC", issuer: BOB } };
const REAL_USDC: Json = { credit_alphanum4: { asset_code: "USDC", issuer: USDC_ISSUER } };
const MAX_I64 = "9223372036854775807";

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

async function show(body: Json): Promise<{ sentence: string; text: string }> {
  const reading: Reading = {
    transaction: await readTransaction(envelope([{ source_account: null, body }], ALICE), context()), network: "mainnet", sources: new Map(),
  };
  render(<Result reading={reading} />);
  const strip = document.querySelector(".strip");
  return { sentence: screen.getByTestId("sentence").textContent, text: strip?.textContent ?? "" };
}
const sell = (more: Record<string, Json> = {}): Json => ({
  manage_sell_offer: { selling: "native", buying: USDC, amount: "1000000000", price: { n: 23, d: 200 }, offer_id: "0", ...more },
});
const strictReceive = (more: Record<string, Json> = {}): Json => ({
  path_payment_strict_receive: {
    send_asset: "native", send_max: "100000000", destination: BOB, dest_asset: USDC, dest_amount: "11500000", path: [], ...more,
  },
});

describe("path payments", () => {
  it("shows both amounts, the receiver, the full issuer and a caution about the name", async () => {
    const { sentence, text } = await show(strictReceive());
    expect(sentence).toMatch(/^Send 1\.15 USDC .* and pay up to 10 XLM$/);
    expect(text).toContain(t.explained);
    expect(text).toContain(ALICE);
    expect(text).toContain(BOB);
    expect(text).toContain("Another account made a token with the same name");
  });

  it("the same account on both sides is an exchange", async () => {
    expect((await show(strictReceive({ destination: ALICE }))).sentence).toMatch(/^Exchange up to 10 XLM for 1\.15 USDC/);
  });

  it("the largest possible maximum has a caution", async () => {
    expect((await show(strictReceive({ send_max: MAX_I64 }))).text).toContain(t.facts.no_practical_limit);
  });
});

describe("offers", () => {
  it("a sell offer has the amount, the price and what happens later", async () => {
    const { sentence, text } = await show(sell({ buying: REAL_USDC }));
    expect(sentence).toMatch(/^Offer to sell 100 XLM for USDC/);
    expect(text).toMatch(/0\.115 USDC.* for 1 XLM/);
    expect(text).toContain(t.classic.exchange.open);
  });

  it("amount 0 removes the offer", async () => {
    const { sentence, text } = await show(sell({ amount: "0", offer_id: "77" }));
    expect(sentence).toMatch(/^Remove offer 77/);
    expect(text).not.toContain("0.115");
  });

  it.each(LOCALES)("is in three languages: %s", async (locale) => {
    change({ locale });
    const { text } = await show(sell());
    expect(text).toContain(MESSAGES[locale].result.classic.exchange.priceLabel);
    expect(text).toContain(MESSAGES[locale].result.classic.exchange.open);
  });
});

it("a type that this page does not know gives null, so the raw contents are shown", () => {
  expect(operationParts({ kind: "someNewOperation" } as unknown as ExplainedOperation, MESSAGES.en)).toBeNull();
});

describe("a permission with no proof of who must approve", () => {
  it.each(LOCALES)("does not say that the step is unknown: %s", (locale) => {
    change({ locale });
    const own = MESSAGES[locale].result;
    render(<Strip view={{ contract: "C", functionName: "submit", raw: [], described: false, reason: "no_auth_path", reasonText: "" }} />);
    expect(document.body.textContent).toContain(own.noApprovalProof);
    expect(document.body.textContent).not.toContain(own.unexplained);
  });
});

describe("the network that the reader selected", () => {
  const reading = async (more: Partial<Reading>): Promise<Reading> => ({
    transaction: await readTransaction(envelope([paymentOp(BOB, "10000000")]), context()), network: "mainnet", sources: new Map(), ...more,
  });

  it("a pasted transaction says that nothing confirms the network", async () => {
    render(<Result reading={await reading({})} />);
    expect(document.body.textContent).toContain(t.networkChoice);
  });

  it("an example and a transaction that already ran do not say it", async () => {
    render(<Result reading={await reading({ example: true })} />);
    expect(document.body.textContent).not.toContain(t.networkChoice);
    cleanup();
    render(<Result reading={await reading({ past: { ledger: 5, successful: true } })} />);
    expect(document.body.textContent).not.toContain(t.networkChoice);
  });
});
