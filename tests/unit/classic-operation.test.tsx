// @vitest-environment jsdom
// WEB-11: show explained classic operations (payment, createAccount, changeTrust, setOptions, accountMerge) in 3 languages
import { cleanup, render, screen } from "@testing-library/react";
import { xdr } from "@stellar/stellar-sdk";
import { readTransaction } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { ALICE, BOB, CAROL, context, envelope, type Json, sha256, USDC_ISSUER } from "../../../readback-core/tests/helpers/build.ts";
import { Result } from "../../components/Result.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import type { Reading } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";

const USDC_ASSET: Json = { credit_alphanum4: { asset_code: "USDC", issuer: USDC_ISSUER } };
const MAX_I64 = "9223372036854775807";

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

function visible(): string {
  const copy = document.body.cloneNode(true) as HTMLElement;
  for (const raw of copy.querySelectorAll("details")) raw.remove();
  return copy.textContent;
}

async function renderOp(op: Json): Promise<string> {
  const reading: Reading = {
    transaction: await readTransaction(envelope([op], ALICE), context()),
    network: "mainnet",
    sources: new Map(),
  };
  render(<Result reading={reading} />);
  return visible();
}

describe("classic operations (WEB-11)", () => {
  it("a payment shows the accounts, the asset with its issuer, the amount, and keeps raw contents", async () => {
    const text = await renderOp({
      source_account: null,
      body: { payment: { destination: BOB, asset: USDC_ASSET, amount: "250000000" } },
    });
    expect(text).toContain(MESSAGES.en.result.explained);
    expect(screen.getByTestId("sentence").textContent).toContain("25 USDC");
    expect(text).toContain(ALICE);
    expect(text).toContain(BOB);
    expect(text).toContain(USDC_ISSUER);
    expect(document.querySelector("details.raw")?.textContent).toContain("250000000");
  });

  it("a new account shows the funder, new account and starting balance", async () => {
    const text = await renderOp({
      source_account: null,
      body: { create_account: { destination: BOB, starting_balance: "15000000" } },
    });
    expect(text).toContain(MESSAGES.en.result.explained);
    expect(screen.getByTestId("sentence").textContent).toContain("1.5 XLM");
    expect(text).toContain(ALICE);
    expect(text).toContain(BOB);
  });

  it("a trustline, its removal, and a liquidity pool share", async () => {
    const add = await renderOp({ source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "500000000" } } });
    expect(add).toContain(MESSAGES.en.result.explained);
    expect(add).toContain("USDC");
    expect(add).toContain(USDC_ISSUER);
    expect(add).toContain("50");

    cleanup();
    const remove = await renderOp({ source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "0" } } });
    expect(remove).toContain(MESSAGES.en.result.explained);
    expect(screen.getByTestId("sentence").textContent).toMatch(/remove/i);

    cleanup();
    const params: Json = { liquidity_pool_constant_product: { asset_a: "native", asset_b: USDC_ASSET, fee: 30 } };
    const poolId = sha256(xdr.LiquidityPoolParameters.fromJson(params).toXdr());
    const pool = await renderOp({ source_account: null, body: { change_trust: { line: { pool_share: params }, limit: MAX_I64 } } });
    expect(pool).toContain(MESSAGES.en.result.explained);
    expect(pool).toContain(poolId);
    expect(pool).toContain("XLM");
    expect(pool).toContain("USDC");
  });

  it("each changed setting in setOptions and account-control caution", async () => {
    const signerKey = xdr.SignerKey.signerKeyTypeEd25519(new Uint8Array(32).fill(3)).toJson() as Json;
    const text = await renderOp({
      source_account: null,
      body: {
        set_options: {
          inflation_dest: null,
          clear_flags: null,
          set_flags: 1,
          master_weight: 0,
          low_threshold: 1,
          med_threshold: 2,
          high_threshold: 3,
          home_domain: "example.com",
          signer: { key: signerKey, weight: 5 },
        },
      },
    });
    expect(text).toContain(MESSAGES.en.result.explained);
    expect(text).toContain("example.com");
    expect(text).toContain(CAROL);
    expect(text).toContain(MESSAGES.en.result.danger);
    expect(text).toContain(MESSAGES.en.result.classic.masterWeightZeroFact);
    expect(screen.getByTestId("sentence").textContent).toContain("7 settings");
  });

  it("#22: setOptions names a single setting and adds auth_immutable fact in three languages", async () => {
    for (const locale of ["en", "es", "fr"] as Locale[]) {
      cleanup();
      change({ locale });
      const single = await renderOp({
        source_account: null,
        body: {
          set_options: {
            inflation_dest: null,
            clear_flags: null,
            set_flags: 4,
            master_weight: null,
            low_threshold: null,
            med_threshold: null,
            high_threshold: null,
            home_domain: null,
            signer: null,
          },
        },
      });
      expect(single).toContain(MESSAGES[locale].result.danger);
      expect(single).toContain(MESSAGES[locale].result.classic.authImmutableFact);
      expect(screen.getByTestId("sentence").textContent?.toLowerCase()).toContain(
        MESSAGES[locale].result.classic.setFlags.toLowerCase(),
      );
    }
  });

  it("a merge shows closing and receiving accounts and a danger caution", async () => {
    const text = await renderOp({ source_account: null, body: { account_merge: BOB } });
    expect(text).toContain(MESSAGES.en.result.explained);
    expect(text).toContain(ALICE);
    expect(text).toContain(BOB);
    expect(text).toContain(MESSAGES.en.result.danger);
  });

  it("a home domain with HTML text is shown as plain text, never as HTML", async () => {
    const html = "<img src=x onerror=alert(1)>";
    const text = await renderOp({
      source_account: null,
      body: {
        set_options: {
          inflation_dest: null,
          clear_flags: null,
          set_flags: null,
          master_weight: null,
          low_threshold: null,
          med_threshold: null,
          high_threshold: null,
          home_domain: html,
          signer: null,
        },
      },
    });
    expect(document.querySelector("img")).toBeNull();
    expect(text).toContain(html);
  });

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("renders payment in %s", async (locale) => {
    change({ locale });
    const text = await renderOp({
      source_account: null,
      body: { payment: { destination: BOB, asset: "native", amount: "10000000" } },
    });
    expect(text).toContain(MESSAGES[locale].result.explained);
    expect(screen.getByTestId("sentence").textContent).toContain("1 XLM");
  });
});
