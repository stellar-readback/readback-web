// WEB-11: explained classic operations (payment, createAccount, changeTrust, setOptions, accountMerge)
import { xdr } from "@stellar/stellar-sdk";
import { envelope as envelopeFrom, type Json, sha256, USDC_ISSUER } from "../../../readback-core/tests/helpers/build.ts";
import { MESSAGES } from "../../lib/messages.ts";
import { ALICE, BOB, CAROL, expect, keyBytes, open, read, test } from "../helpers/page.ts";

const t = MESSAGES.en;
const envelope = (operations: Json[]): string => envelopeFrom(operations, ALICE);
const USDC_ASSET: Json = { credit_alphanum4: { asset_code: "USDC", issuer: USDC_ISSUER } };
const MAX_I64 = "9223372036854775807";

test.describe("explained classic operations (WEB-11)", () => {
  test("payment shows sentence, accounts, issued asset with issuer, and collapsible raw contents", async ({ page }) => {
    await open(page);
    await read(page, envelope([{ source_account: null, body: { payment: { destination: BOB, asset: USDC_ASSET, amount: "250000000" } } }]));
    const strip = page.locator(".strip");
    await expect(strip.getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(page.getByTestId("sentence")).toContainText("25 USDC");
    await expect(strip).toContainText(ALICE);
    await expect(strip).toContainText(BOB);
    await expect(strip).toContainText(USDC_ISSUER);
    const raw = page.locator("li > details.raw");
    await expect(raw).not.toHaveAttribute("open", "");
    await raw.locator("summary").click();
    await expect(raw).toContainText("250000000");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("createAccount shows funder, new account and starting balance", async ({ page }) => {
    await open(page);
    await read(page, envelope([{ source_account: null, body: { create_account: { destination: BOB, starting_balance: "15000000" } } }]));
    const strip = page.locator(".strip");
    await expect(strip.getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(page.getByTestId("sentence")).toContainText("1.5 XLM");
    await expect(strip).toContainText(ALICE);
    await expect(strip).toContainText(BOB);
    const raw = page.locator("li > details.raw");
    await expect(raw).not.toHaveAttribute("open", "");
  });

  test("changeTrust shows asset trustline, removal, and liquidity pool share with pool ID", async ({ page }) => {
    await open(page);
    await read(page, envelope([{ source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "500000000" } } }]));
    await expect(page.locator(".strip").getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(page.getByTestId("sentence")).toContainText("USDC");
    await expect(page.locator(".strip")).toContainText(USDC_ISSUER);
    await expect(page.locator(".strip")).toContainText("50");

    await read(page, envelope([{ source_account: null, body: { change_trust: { line: USDC_ASSET, limit: "0" } } }]));
    await expect(page.getByTestId("sentence")).toContainText(/remove/i);
    await expect(page.locator(".strip")).toContainText(t.result.classic.limitRemove);

    const params: Json = { liquidity_pool_constant_product: { asset_a: "native", asset_b: USDC_ASSET, fee: 30 } };
    const poolId = sha256(xdr.LiquidityPoolParameters.fromJson(params).toXdr());
    await read(page, envelope([{ source_account: null, body: { change_trust: { line: { pool_share: params }, limit: MAX_I64 } } }]));
    await expect(page.locator(".strip").getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(page.locator(".strip")).toContainText(poolId);
    await expect(page.locator(".strip")).toContainText("XLM");
    await expect(page.locator(".strip")).toContainText("USDC");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("setOptions shows changed settings and account-control danger caution", async ({ page }) => {
    const signerKey = xdr.SignerKey.signerKeyTypeEd25519(keyBytes(CAROL)).toJson() as Json;
    await open(page);
    await read(page, envelope([{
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
    }]));
    const strip = page.locator(".strip");
    await expect(strip.getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(strip).toContainText("example.com");
    await expect(strip).toContainText(CAROL);
    await expect(strip.getByText(t.result.danger)).toBeVisible();
    await expect(page.locator("li > details.raw")).not.toHaveAttribute("open", "");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("accountMerge shows closing and receiving accounts and account-closing danger caution", async ({ page }) => {
    await open(page);
    await read(page, envelope([{ source_account: null, body: { account_merge: BOB } }]));
    const strip = page.locator(".strip");
    await expect(strip.getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(strip).toContainText(ALICE);
    await expect(strip).toContainText(BOB);
    await expect(strip.getByText(t.result.danger)).toBeVisible();
    await expect(page.locator("li > details.raw")).not.toHaveAttribute("open", "");
  });

  test("a path payment and an offer are explained, and the offer says that it stays open", async ({ page }) => {
    await open(page);
    await read(page, envelope([
      { source_account: null, body: { path_payment_strict_receive: { send_asset: "native", send_max: "100000000", destination: BOB, dest_asset: USDC_ASSET, dest_amount: "11500000", path: [] } } },
      { source_account: null, body: { manage_sell_offer: { selling: "native", buying: USDC_ASSET, amount: "1000000000", price: { n: 23, d: 200 }, offer_id: "0" } } },
    ]));
    await expect(page.getByTestId("sentence").first()).toContainText("and pay up to 10 XLM");
    await expect(page.getByTestId("sentence").last()).toContainText("Offer to sell 100 XLM for USDC");
    await expect(page.getByText(t.result.classic.exchange.open)).toBeVisible();
    await expect(page.getByText(t.result.networkChoice)).toBeVisible();
    await expect(page.getByText(t.result.notExplained, { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
