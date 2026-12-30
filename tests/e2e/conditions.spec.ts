// WEB-10: transaction conditions (fee, fee-bump, memo, time bounds, extra signers) including 320 px narrow layout
import { xdr } from "@stellar/stellar-sdk";
import { feeBump, type Json, paymentOp } from "../../../readback-core/tests/helpers/build.ts";
import { MESSAGES } from "../../lib/messages.ts";
import { ALICE, BOB, CAROL, expect, keyBytes, open, read, test } from "../helpers/page.ts";

const t = MESSAGES.en;
const c = t.result.conditions;

function txEnvelope(opts: { fee?: number; memo?: Json; cond?: Json; operations?: Json[] } = {}): string {
  const json: Json = {
    tx: {
      tx: {
        source_account: ALICE,
        fee: opts.fee ?? 100,
        seq_num: "1",
        cond: opts.cond ?? "none",
        memo: opts.memo ?? "none",
        operations: opts.operations ?? [paymentOp(BOB, "10000000")],
        ext: "v0",
      },
      signatures: [],
    },
  };
  return xdr.TransactionEnvelope.fromJson(json).toXdr("base64");
}

test.describe("transaction conditions (WEB-10)", () => {
  test("a text memo and no time limit show clearly with zero horizontal overflow", async ({ page }) => {
    await open(page);
    await read(page, txEnvelope({ fee: 500, memo: { text: "invoice-42" } }));
    const section = page.getByRole("region", { name: c.title });
    await expect(section).toBeVisible();
    await expect(section).toContainText("0.00005 XLM");
    await expect(section.getByText(c.memoText)).toBeVisible();
    await expect(section.getByText("invoice-42")).toBeVisible();
    await expect(section.getByText(c.noTimeLimit)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("a fee-bump transaction shows outer fee, inner fee, fee payer, no memo and no time limit", async ({ page }) => {
    await open(page);
    await read(page, feeBump([paymentOp(BOB, "10000000")], ALICE, CAROL));
    const section = page.getByRole("region", { name: c.title });
    await expect(section).toBeVisible();
    await expect(section).toContainText("0.00004 XLM");
    await expect(section).toContainText("0.00001 XLM");
    await expect(section.getByText(c.feePayer)).toBeVisible();
    await expect(section.getByText(CAROL)).toBeVisible();
    await expect(section.getByText(c.noMemo)).toBeVisible();
    await expect(section.getByText(c.noTimeLimit)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("time bounds and extra signers fit on screen with zero horizontal overflow", async ({ page }) => {
    const signer = xdr.SignerKey.signerKeyTypeEd25519(keyBytes(CAROL)).toJson() as Json;
    await open(page);
    await read(page, txEnvelope({
      cond: {
        v2: {
          time_bounds: { min_time: "1798761600", max_time: "1801440000" },
          ledger_bounds: null,
          min_seq_num: null,
          min_seq_age: "0",
          min_seq_ledger_gap: 0,
          extra_signers: [signer],
        },
      },
    }));
    const section = page.getByRole("region", { name: c.title });
    await expect(section).toBeVisible();
    await expect(section).toContainText(/2027/);
    await expect(section.getByText(c.noTimeLimit)).toHaveCount(0);
    await expect(section.getByText(c.extraSigners)).toBeVisible();
    await expect(section.getByText(CAROL)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
