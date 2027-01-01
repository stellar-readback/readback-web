// PRD R23: /editor and /learn
import { readFileSync } from "node:fs";
import { contract, fnSpec, TOKEN } from "../../../readback-core/tests/helpers/build.ts";
import { wasmWithSpec } from "../../../readback-core/tests/helpers/fake-ledger.ts";
import { MESSAGES } from "../../lib/messages.ts";
import { expect, labelFile, slowCode, test } from "../helpers/page.ts";

const e = MESSAGES.en.editor;
const ID = contract(80);

test("choose a contract, change a label, see the result and download the file", async ({ page }) => {
  const { hash } = labelFile("Soroswap pair token");
  await page.goto("/editor");
  await page.getByLabel(e.choose).selectOption({ label: "Soroswap pair token" });
  await page.getByLabel(e.fn, { exact: true }).selectOption("transfer");
  const outcome = page.locator(".outcome");
  await expect(outcome.getByText(e.valid)).toBeVisible();
  await page.getByLabel(e.label, { exact: true }).first().fill("Changed label");
  await expect(outcome.locator("dt").getByText("Changed label")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: e.download }).click()]);
  expect(file.suggestedFilename()).toBe(`${hash}.json`);
  const document = JSON.parse(readFileSync(await file.path(), "utf8")) as { version: number; wasm_hashes: string[]; functions: Record<string, { fields: { label: string }[] }> };
  expect(document).toMatchObject({ version: 1, wasm_hashes: [hash] });
  expect(document.functions["transfer"]?.fields[0]?.label).toBe("Changed label");
});

test("an error stops the download", async ({ page }) => {
  await page.goto("/editor");
  await page.getByLabel(e.choose).selectOption({ label: "Soroswap pair token" });
  await page.getByLabel(e.path, { exact: true }).first().fill("no_such_input");
  await expect(page.locator(".outcome").getByText(e.errors)).toBeVisible();
  await expect(page.getByRole("button", { name: e.download })).toBeDisabled();
});

test("load a contract ID and write its first labels", async ({ page, net }) => {
  const hash = net.ledger.code(wasmWithSpec([fnSpec("stake", [["who", "address"], ["amount", "i128"]])]));
  net.ledger.instance(ID, { wasm: hash });
  await page.goto("/editor");
  await page.getByLabel(e.own).fill(ID);
  await page.getByRole("button", { name: e.load, exact: true }).click();
  await page.getByRole("button", { name: e.start }).click();
  await page.getByLabel(e.intent, { exact: true }).fill("Stake tokens");
  await expect(page.locator(".outcome").getByTestId("sentence")).toHaveText("Stake tokens");
  await expect(page.locator(".outcome dt")).toHaveText(["who", "amount"]);
  await expect(page.locator(".outcome").getByText(e.valid)).toBeVisible();
});

test.describe("on a slow connection, before the code of the page is active", () => {
  test.beforeEach(({ page }) => slowCode(page));

  test("a contract ID is not lost", async ({ page, net }) => {
    const hash = net.ledger.code(wasmWithSpec([fnSpec("stake", [["who", "address"]])]));
    net.ledger.instance(ID, { wasm: hash });
    await page.goto("/editor", { waitUntil: "commit" });
    await page.getByLabel(e.own).fill(ID);
    await page.getByRole("button", { name: e.load, exact: true }).click();
    await expect(page.getByRole("button", { name: e.start })).toBeVisible();
  });

  test("the selected label file is not lost", async ({ page }) => {
    const { hash } = labelFile("Soroswap pair token");
    await page.goto("/editor", { waitUntil: "commit" });
    await page.getByLabel(e.choose).selectOption({ label: "Soroswap pair token" });
    await expect(page.locator(".bench")).toBeVisible();
    await expect(page.getByLabel(e.choose)).toHaveValue(hash);
  });
});

test("a contract ID that is not correct, or not on the network", async ({ page }) => {
  await page.goto("/editor");
  for (const [text, message] of [["CABC", e.bad], [ID, e.missing]] as const) {
    await page.getByLabel(e.own).fill(text);
    await page.getByRole("button", { name: e.load, exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
  }
});

test("the learn page uses no network and links to the check page", async ({ page, net }) => {
  const { learn } = MESSAGES.en;
  await page.goto("/learn");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(learn.title);
  await page.getByRole("link", { name: learn.cta }).click();
  await expect(page.locator("#input")).toBeVisible();
  expect(net.sent).toEqual([]);
});

test("the check page links to the steps that say how to copy a transaction", async ({ page, net }) => {
  const { check, learn } = MESSAGES.en;
  await page.goto("/");
  await page.getByRole("link", { name: check.how }).click();
  await expect(page).toHaveURL(/\/learn#copy$/);
  const guide = page.locator("#copy");
  await expect(guide.getByRole("heading", { level: 2 })).toHaveText(learn.guide.title);
  await expect(guide.getByRole("listitem")).toHaveText(learn.guide.steps);
  const first = guide.getByRole("listitem").first();
  await expect(first).toHaveCSS("display", "list-item");
  await expect(first).toHaveCSS("list-style-type", "decimal");
  expect(net.sent).toEqual([]);
});

test("loading an unlisted contract with the same Wasm hash leaves the project dropdown unselected (WEB-29)", async ({ page, net }) => {
  const { hash, file: { review } } = labelFile("Soroswap pair token");
  const [listed = ""] = review.contracts;
  net.ledger.instance(listed, { wasm: hash });

  await page.goto("/editor");
  const choose = page.getByLabel(e.choose);

  // TOKEN has the same Wasm hash as Soroswap pair token, but is not in its review.contracts list.
  await page.getByLabel(e.own).fill(TOKEN);
  await page.getByRole("button", { name: e.load, exact: true }).click();
  await expect(page.locator(".outcome pre")).toContainText(hash);
  await expect(choose).toHaveValue("");

  // A contract listed in the review selects the project name.
  await page.getByLabel(e.own).fill(listed);
  await page.getByRole("button", { name: e.load, exact: true }).click();
  await expect(choose).toHaveValue(hash);
});
