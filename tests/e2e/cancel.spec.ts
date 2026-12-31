// WEB-21 (PRD B8): cancel a slow reading, stop further RPC requests, and keep the pasted text
import { addr, envelope, i128, invokeOp, USDC_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { MESSAGES } from "../../lib/messages.ts";
import { NETWORKS } from "../../lib/networks.ts";
import { ALICE, BOB, expect, open, test } from "../helpers/page.ts";

const t = MESSAGES.en;
const TX = envelope([invokeOp({ contract: USDC_SAC, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(250_000_000)] })], ALICE);
const RPC_HOST = new URL(NETWORKS.mainnet.rpcUrl).host;

test("cancels a slow reading: stops further requests and keeps the pasted text (WEB-21)", async ({ page }) => {
  await open(page);

  let holdRpc = true;
  let rpcRequests = 0;
  const held: (() => void)[] = [];

  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.url().startsWith("http") && new URL(request.url()).host === RPC_HOST && request.method() === "POST") {
      rpcRequests++;
      if (holdRpc) {
        await new Promise<void>((resolve) => {
          held.push(resolve);
        });
        try {
          await route.fulfill({
            headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" },
            json: { jsonrpc: "2.0", id: 1, result: { entries: [], latestLedger: 1000 } },
          });
        } catch {
          // Request was already aborted by Cancel before the held promise settled.
        }
        return;
      }
    }
    await route.fallback();
  });

  await page.locator("#input").fill(TX);
  await page.locator("form button[type=submit]").click();

  const cancel = page.getByRole("button", { name: t.check.cancel });
  await expect(cancel).toBeVisible();
  await expect.poll(() => rpcRequests).toBeGreaterThan(0);
  const requestsAtCancel = rpcRequests;

  await cancel.click();

  await expect(cancel).toBeHidden();
  await expect(page.getByRole("button", { name: t.check.button })).toBeEnabled();
  await expect(page.locator("#input")).toHaveValue(TX);
  await expect(page.locator("#reading")).toHaveCount(0);
  await expect(page.locator("#problem")).toHaveCount(0);

  // Release any held RPC route and verify no new request starts and no stale result renders.
  holdRpc = false;
  for (const release of held.splice(0)) release();
  await page.waitForTimeout(200);

  expect(rpcRequests).toBe(requestsAtCancel);
  await expect(page.locator("#reading")).toHaveCount(0);
  await expect(page.locator("#problem")).toHaveCount(0);
  await expect(page.locator("#input")).toHaveValue(TX);

  // Submitting again after cancelling works normally.
  await page.locator("form button[type=submit]").click();
  await expect(page.getByTestId("sentence")).toContainText("25 USDC");
});
