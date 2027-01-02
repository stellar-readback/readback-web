// PRD R12, R29, R30, R31, S3, S6, S7, S8: the first page
import type { Page } from "@playwright/test";
import { Keypair } from "@stellar/stellar-sdk";
import { assetContractId } from "stellar-readback";
import {
  addr, authEntry, contract, credentials, envelope as envelopeFrom, feeBump, i128, invocationJson, invokeOp, type Json, legacyPreimage,
  paymentOp, preimageWithAddress, PUBLIC, struct, TESTNET, TOKEN, USDC_ISSUER, USDC_SAC,
} from "../../../readback-core/tests/helpers/build.ts";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import { ALICE, asset, BOB, CAROL, deploy, expect, keyBytes, labelFile, type Net, open, phrase, read, slowCode, test } from "../helpers/page.ts";

const t = MESSAGES.en;
const envelope = (operations: Json[]): string => envelopeFrom(operations, ALICE);
const HASH = "ab".repeat(32);
const short = (id: string): string => `${id.slice(0, 5)}…${id.slice(-5)}`;
const short4 = (id: string): string => `${id.slice(0, 4)}…${id.slice(-4)}`;
const send = (token: string, from = ALICE) => ({ contract: token, fn: "transfer", args: [addr(from), addr(BOB), i128(250_000_000)] as Json[] });
const sentence = (amount: string, to = BOB): string => phrase("en", "Send tokens", { Amount: amount, Recipient: short(to) });

test("on a slow connection, a text that comes before the page is active is not lost", async ({ page }) => {
  await slowCode(page);
  await page.goto("/", { waitUntil: "commit" });
  await read(page, envelope([invokeOp(send(TOKEN))]));
  await expect(page.getByTestId("sentence").first()).toContainText(short(BOB));
  await expect(page.getByText(t.check.exampleNote)).toHaveCount(0);
});

test.describe("examples without a network", () => {
  // The facts come from the XDR of the three examples, read with the Stellar SDK.
  const RECEIVER = "GDEZZGDKKC36BUTO3YH27K5BLKO42NC7CBH4QTUAIZLK3E5XGOI6V2X6";
  test("all three work, and nothing is requested", async ({ page, net, context }) => {
    net.down = true;
    await open(page);
    await context.setOffline(true);
    const main = page.getByRole("region", { name: t.result.title });
    const button = (name: string) => page.getByRole("button", { name, exact: true });

    await button(t.check.example.transfer).click();
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC", RECEIVER));
    await expect(main.getByText(RECEIVER).first()).toBeVisible(); // the full address
    await expect(main.getByText(t.check.exampleNote)).toBeVisible();

    await button(t.check.example.swap).click();
    await expect(page.getByTestId("sentence")).toHaveText(phrase("en", "Swap tokens", { "You pay": "100 XLM", "Min. received": "24 USDC" }));
    await expect(main.getByText(/January 1, 2040/).first()).toBeVisible();
    await expect(main.getByRole("article").getByText(t.result.draft)).toBeVisible();
    await expect(main.locator("ul.tree").getByText(t.result.draft)).toBeVisible();
    await expect(main.getByRole("article").getByText(t.result.labels("Soroswap router"))).toBeVisible();
    await expect(main.locator("ul.tree").getByText(t.result.labels("Soroswap router"))).toBeVisible();
    await expect(main.getByText(t.result.otherContract)).toHaveCount(0);

    await button(t.check.example.unknown).click();
    await expect(main.getByText(t.result.notExplained, { exact: true })).toBeVisible();
    // The warning must be on the call and also on the permission.
    await expect(main.getByRole("article").getByText(t.result.unexplained)).toBeVisible();
    await expect(main.locator("ul.tree").getByText(t.result.unexplained)).toBeVisible();
    await expect(main.locator("li > details.raw").getByText("5000000")).toBeVisible(); // the raw call is open
    expect(net.sent).toEqual([]);
  });
});

test.describe("a pasted transaction", () => {
  test("the sentence comes before the fields, the permissions and the full call", async ({ page }) => {
    await open(page);
    await read(page, envelope([invokeOp(send(USDC_SAC), [authEntry("source_account", invocationJson(send(USDC_SAC)))])]));
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC"));
    const top = async (selector: string): Promise<number> => (await page.locator(selector).first().boundingBox())?.y ?? NaN;
    const places = [await top("[data-testid=sentence]"), await top(".strip .lines"), await top(".permissions"), await top("li > details.raw")];
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places).not.toContain(NaN);
    await page.locator("li > details.raw summary").last().click();
    await expect(page.getByText("250000000").last()).toBeVisible();
    await expect(page.getByText(USDC_ISSUER).first()).toBeVisible();
  });

  test("no request contains the transaction or an account of it", async ({ page, net }) => {
    await open(page);
    const text = envelope([invokeOp(send(TOKEN), [authEntry(credentials.v2(CAROL), invocationJson(send(TOKEN, CAROL)))])]);
    await read(page, text);
    await expect(page.getByTestId("sentence")).toHaveText(sentence(`25 POOL (unverified, ${short4(TOKEN)})`));
    expect(net.sent.length).toBeGreaterThan(0);
    const bytes = Buffer.from(text, "base64");
    const accounts = [ALICE, BOB, CAROL].map(keyBytes);
    const parts = accounts.flatMap((account) => [0, 1, 2].map((lead) => Buffer.concat([Buffer.alloc(lead), account]).toString("base64").slice(4, 40)));
    expect(parts.filter((part) => text.includes(part)).length).toBeGreaterThanOrEqual(3); // this search finds the accounts in the transaction
    for (const { url, body } of [...net.sent, ...net.own]) {
      const all = `${url} ${decodeURIComponent(url)} ${body}`;
      expect(all).not.toContain(text);
      // The contract ID is permitted, so search for the accounts: base64 writes the same bytes in three ways.
      for (const part of parts) expect(all).not.toContain(part);
      expect(all).not.toContain(bytes.toString("hex").slice(0, 80));
      for (const id of [ALICE, BOB, CAROL]) expect(all).not.toContain(id);
      const { params } = JSON.parse(body || "{}") as { params?: { keys?: string[]; transaction?: string } };
      for (const part of [...(params?.keys ?? []), params?.transaction ?? ""]) {
        for (const account of accounts) expect(Buffer.from(part, "base64").includes(account)).toBe(false);
      }
    }
    expect(page.url()).not.toContain(text.slice(0, 20));
    const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
    expect(stored).not.toContain(text.slice(0, 40));
  });

  test("an amount with an unverified name is marked near the sentence", async ({ page }) => {
    await open(page);
    await read(page, envelope([invokeOp(send(TOKEN))]));
    await expect(page.getByTestId("sentence")).toHaveText(sentence(`25 POOL (unverified, ${short4(TOKEN)})`));
    const strip = page.locator(".strip");
    await expect(strip.getByText(t.result.unverified("25 POOL"))).toBeVisible();
    await expect(strip.locator("details")).toHaveCount(0); // the mark is not in the full call
    await expect(strip.getByText(t.result.allKnown)).toHaveCount(0);
  });

  test("a project is named only for a contract in the review of its labels", async ({ page, net }) => {
    const { hash, file: { review } } = labelFile("Soroswap pair token");
    const [listed = ""] = review.contracts;
    net.ledger.instance(listed, { wasm: hash });
    const strip = page.locator(".strip");
    await open(page);

    await read(page, envelope([invokeOp(send(listed))]));
    await expect(strip.getByText(t.result.labels(review.name))).toBeVisible();
    await expect(strip.getByText(t.result.otherContract)).toHaveCount(0);

    // TOKEN has the same code, but it is not in the review.
    await read(page, envelope([invokeOp(send(TOKEN), [authEntry("source_account", invocationJson(send(TOKEN)))])]));
    await expect(strip.getByText(t.result.otherContract)).toBeVisible();
    await expect(strip.getByText(t.result.draft)).toBeVisible();
    await expect(strip.getByText(t.result.allKnown)).toHaveCount(0);
    await expect(strip.getByRole("link")).toHaveCount(0);
    await expect(page.getByRole("region", { name: t.result.title })).not.toContainText("Soroswap");
  });

  test("an unverified name is also marked in the permission list", async ({ page }) => {
    await open(page);
    await read(page, envelope([paymentOp(BOB, "10000000"), invokeOp(send(USDC_SAC), [authEntry(credentials.v2(CAROL), invocationJson(send(TOKEN, CAROL)))])]));
    const node = page.locator(".permissions .node");
    await expect(node).toContainText("25 POOL");
    await expect(page.locator(".permissions").getByText(t.result.unverified("25 POOL"))).toBeVisible();
  });

  test("a token that imitates USDC is marked", async ({ page, net }) => {
    const imitation = contract(77);
    deploy(net.ledger, imitation, "Soroswap pair token");
    net.ledger.results["symbol"] = { string: "USDC" };
    await open(page);
    await read(page, envelope([invokeOp(send(imitation))]));
    await expect(page.locator(".strip").getByText(t.result.unverified("25 USDC"))).toBeVisible();
    await expect(page.getByText(t.result.issuer("circle.com"))).toHaveCount(0);
  });

  test("a Stellar asset with a false name in its contract is not explained", async ({ page, net }) => {
    const other = contract(78);
    asset(net.ledger, other, `USDC:${USDC_ISSUER}`); // the ID is not the hash of this asset
    await open(page);
    await read(page, envelope([invokeOp(send(other))]));
    await expect(page.locator(".strip").getByText(t.result.notExplained, { exact: true })).toBeVisible();
    await expect(page.getByTestId("sentence")).not.toContainText("USDC");
  });

  test("list items that have no label give a caution near the sentence", async ({ page, net }) => {
    const pool = contract(79);
    deploy(net.ledger, pool, "Blend lending pool v2");
    const { fields = [] } = labelFile("Blend lending pool v2").file.descriptor.functions["submit"] ?? {};
    const covered = new Set(fields.filter(({ path }) => path[0] === "requests").map(({ path }) => path[1])).size;
    expect(covered).toBeGreaterThan(0);
    const request = struct({ address: addr(USDC_SAC), amount: i128(10_000_000), request_type: { u32: 0 } });
    const args = [addr(ALICE), addr(ALICE), addr(ALICE), { vec: Array.from({ length: covered + 2 }, () => request) }];
    await open(page);
    await read(page, envelope([invokeOp({ contract: pool, fn: "submit", args })]));
    await expect(page.locator(".strip").getByText(t.result.explained, { exact: true })).toBeVisible();
    await expect(page.locator(".strip").getByText(t.result.unshown(2))).toBeVisible();
  });

  test("each operation is shown, and one that Readback does not explain says so", async ({ page }) => {
    await open(page);
    const manageData: Json = {
      source_account: null,
      body: { manage_data: { data_name: "note", data_value: null } },
    };
    await read(page, feeBump([manageData, invokeOp(send(USDC_SAC))], ALICE, CAROL));
    await expect(page.getByText(t.result.step(1, 2))).toBeVisible();
    await expect(page.getByText(t.result.step(2, 2))).toBeVisible();
    await expect(page.getByText(t.result.notExplained, { exact: true })).toBeVisible();
    await expect(page.locator(".account").getByText(CAROL)).toBeVisible();
  });

  test("a permission that is signed alone, of the new type and of the old type", async ({ page }) => {
    await open(page);
    await read(page, preimageWithAddress(ALICE, invocationJson(send(USDC_SAC)), 4242));
    await expect(page.locator(".permissions")).toContainText("25 USDC");
    await expect(page.locator(".permissions")).toContainText(t.result.expires(4242));
    await read(page, legacyPreimage(invocationJson(send(USDC_SAC))));
    await expect(page.locator(".permissions")).toContainText(t.result.oldType);
    await expect(page.locator(".node-sentence")).not.toContainText("25 USDC");
  });

  test("text for the other network says so", async ({ page }) => {
    await open(page);
    await read(page, preimageWithAddress(ALICE, invocationJson(send(USDC_SAC)), 4242, TESTNET));
    await expect(page.getByRole("alert").filter({ hasText: t.problems.wrong_network })).toBeVisible();
  });

  test("a network error shows the raw call alongside the error and is not an explanation (WEB-2)", async ({ page, net }) => {
    net.down = true;
    await open(page);
    await read(page, envelope([invokeOp(send(USDC_SAC))]));
    await expect(page.getByRole("alert").filter({ hasText: t.problems.network })).toBeVisible();
    const main = page.getByRole("region", { name: t.result.title });
    await expect(main.getByText(t.result.notExplained, { exact: true })).toBeVisible();
    await expect(main.getByText(t.result.explained, { exact: true })).toHaveCount(0);
    for (const part of [USDC_SAC, "transfer", ALICE, BOB, "250000000"]) {
      await expect(main.getByText(part).first()).toBeVisible();
    }
  });

  test("new text removes the old result", async ({ page }) => {
    await open(page);
    await read(page, envelope([invokeOp(send(USDC_SAC))]));
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC"));
    await page.locator("#input").fill("something else");
    await expect(page.getByTestId("sentence")).toHaveCount(0);
  });
});

/** Gives a hash to the page and agrees to send it. */
async function lookUp(page: Page, hash: string): Promise<void> {
  await read(page, hash);
  await page.getByRole("button", { name: t.check.hashYes }).click();
}

test.describe("a transaction hash", () => {
  test("a failed transaction shows its notice above the sentence", async ({ page, net }) => {
    net.ledger.ran(HASH, envelope([invokeOp(send(USDC_SAC))]), 500, "FAILED");
    await open(page);
    await lookUp(page, HASH);
    const notice = page.getByText(t.result.failed(500));
    await expect(notice).toBeVisible();
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC"));
    expect((await notice.boundingBox())?.y).toBeLessThan((await page.getByTestId("sentence").boundingBox())?.y ?? 0);
  });

  test("a transaction that ran does not show the notice", async ({ page, net }) => {
    net.ledger.ran(HASH, envelope([invokeOp(send(USDC_SAC))]), 500, "SUCCESS");
    await open(page);
    await lookUp(page, HASH);
    await expect(page.getByText(t.result.done(500))).toBeVisible();
    await expect(page.getByText(t.result.failed(500))).toHaveCount(0);
  });

  test("a contract that changed later is not explained", async ({ page, net }) => {
    net.ledger.ran(HASH, envelope([invokeOp(send(TOKEN))]), 99, "SUCCESS"); // the instance changed at ledger 100
    await open(page);
    await lookUp(page, HASH);
    await expect(page.locator(".strip").getByText(t.result.notExplained, { exact: true })).toBeVisible();
  });

  test("a hash that the server does not have", async ({ page }) => {
    await open(page);
    await lookUp(page, HASH);
    await expect(page.getByRole("alert").filter({ hasText: t.problems.not_found })).toBeVisible();
  });
});

test.describe("the page asks before it sends 64 characters that can be a private key", () => {
  const rawKey = (): string => Buffer.from(Keypair.random().rawSecretKey()).toString("hex");
  const question = (page: Page, locale: Locale = "en") => page.getByRole("alert").filter({ hasText: MESSAGES[locale].problems.hash });
  const isIn = (net: Net, text: string): boolean => [...net.sent, ...net.own].some(({ url, body }) => (url + body).toLowerCase().includes(text.toLowerCase()));

  for (const [name, change] of [
    ["lower case", (key: string) => key],
    ["upper case", (key: string) => key.toUpperCase()],
    ["with spaces", (key: string) => ` ${key.slice(0, 32)} ${key.slice(32)} `],
  ] as const) {
    test(`"no" clears the field, and nothing was sent: ${name}`, async ({ page, net }) => {
      const key = rawKey();
      await open(page);
      await read(page, change(key));
      await expect(question(page)).toBeVisible();
      await page.getByRole("button", { name: t.check.hashNo }).click();
      await expect(page.locator("#input")).toHaveValue("");
      await expect(page.locator("#input")).toBeFocused();
      await expect(question(page)).toHaveCount(0);
      expect(net.sent).toEqual([]);
      expect(isIn(net, key)).toBe(false);
    });
  }

  test("only \"yes\" sends the hash, also after a second question", async ({ page, net }) => {
    await open(page);
    await read(page, HASH);
    await expect(question(page)).toBeVisible();
    await page.locator("#input").fill("cd".repeat(32)); // an answer is for one text only
    await expect(question(page)).toHaveCount(0);
    await page.locator("form button[type=submit]").click();
    await expect(question(page)).toBeVisible();
    expect(net.sent).toEqual([]);
    await page.getByRole("button", { name: t.check.hashYes }).click();
    await expect(page.getByRole("alert").filter({ hasText: t.problems.not_found })).toBeVisible();
    expect(isIn(net, "cd".repeat(32))).toBe(true);
    expect(isIn(net, HASH)).toBe(false);
  });

  test("with only the keyboard, the first answer is \"no\"", async ({ page, net }) => {
    await open(page);
    await page.locator("#input").fill(HASH);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(question(page)).toBeVisible();
    await expect(page.locator("#input")).toBeFocused();
    await expect(page.locator("#input")).toHaveAccessibleDescription(new RegExp(t.problems.hash.slice(0, 32).replace("?", "\\?")));
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: t.check.hashNo })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: t.check.hashYes })).toBeFocused();
    expect(net.sent).toEqual([]);
  });

  for (const locale of ["en", "es", "fr"] as const) {
    test(`the question and the answers fit on the page: ${locale}`, async ({ page }) => {
      await open(page);
      await page.locator("header select").first().selectOption(locale);
      await read(page, HASH);
      await expect(question(page, locale)).toBeVisible();
      await expect(page.getByRole("button", { name: MESSAGES[locale].check.hashNo })).toBeVisible();
      await expect(page.getByRole("button", { name: MESSAGES[locale].check.hashYes })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  }
});

test.describe("a secret is refused", () => {
  const WORDS = "legal winner thank year wave sausage worth useful legal winner thank yellow"; // the public test phrase of BIP-39
  for (const [name, make] of [
    ["a secret key", () => Keypair.random().secret()],
    ["a secret key in a sentence", () => `my key: ${Keypair.random().secret()} ok?`],
    ["a seed phrase", () => WORDS],
  ] as const) {
    test(name, async ({ page, net }) => {
      const secret = make();
      await open(page);
      await page.locator("#input").fill(secret);
      await expect(page.locator("#input")).toHaveValue("");
      await expect(page.getByRole("alert").filter({ hasText: t.problems.secret })).toBeVisible();
      const left = await page.evaluate(() => document.documentElement.outerHTML + JSON.stringify([{ ...localStorage }, { ...sessionStorage }]) + location.href);
      expect(left.includes(secret)).toBe(false);
      expect([...net.sent, ...net.own].some(({ url, body }) => (url + body).includes(secret))).toBe(false);
      expect(net.sent).toEqual([]);
    });
  }

  test("typed one character at a time", async ({ page }) => {
    const secret = Keypair.random().secret();
    await open(page);
    await page.locator("#input").pressSequentially(secret);
    await expect(page.locator("#input")).toHaveValue("");
    await expect(page.getByRole("alert").filter({ hasText: t.problems.secret })).toBeVisible();
  });
});

test.describe("network indicator and switching (WEB-8)", () => {
  test("shows the network in each result and clears the old result on network switch", async ({ page }) => {
    await open(page);
    const main = page.getByRole("region", { name: t.result.title });
    await expect(main.getByText(t.result.network(t.networks.mainnet))).toBeVisible();

    await read(page, envelope([invokeOp(send(USDC_SAC))]));
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC"));
    await expect(main.getByText(t.result.network(t.networks.mainnet))).toBeVisible();

    // Switching the network removes the old result from the page.
    await page.getByLabel(t.network).selectOption("testnet");
    await expect(main).toHaveCount(0);
    await expect(page.getByTestId("sentence")).toHaveCount(0);

    // A new reading on testnet shows testnet.
    await read(page, envelope([paymentOp(BOB, "10000000")]));
    await expect(main.getByText(t.result.network(t.networks.testnet))).toBeVisible();

    // An example always shows mainnet, even while testnet is selected.
    await page.getByRole("button", { name: t.check.example.transfer, exact: true }).click();
    await expect(main.getByText(t.result.network(t.networks.mainnet))).toBeVisible();
  });
});

test.describe("oversized input is refused quickly (WEB-20)", () => {
  test("pasting more than 200,000 characters shows a clear problem quickly and sends nothing", async ({ page, net }) => {
    await open(page);
    const huge = "S".repeat(250_000);
    const start = Date.now();
    await page.locator("#input").fill(huge);
    await expect(page.getByRole("alert").filter({ hasText: t.problems.too_long })).toBeVisible();
    expect(Date.now() - start).toBeLessThan(3000);
    await expect(page.locator("#input")).toHaveValue("");
    expect(net.sent).toEqual([]);
  });
});

test.describe("label status and source in the permission list (WEB-7)", () => {
  test("nested permissions show draft status and project name only for a listed contract", async ({ page, net }) => {
    const { hash, file: { review } } = labelFile("Soroswap pair token");
    const [listed = ""] = review.contracts;
    net.ledger.instance(listed, { wasm: hash });

    const tree = invocationJson({
      ...send(listed),
      children: [send(TOKEN)],
    });
    await open(page);
    await read(page, envelope([invokeOp(send(USDC_SAC), [authEntry(credentials.v2(ALICE), tree)])]));

    const permissions = page.locator(".permissions");
    const nodes = permissions.locator(".node");
    await expect(nodes).toHaveCount(2);

    const rootNode = nodes.nth(0);
    await expect(rootNode.getByText(t.result.labels(review.name))).toBeVisible();
    await expect(rootNode.getByText(t.result.draft)).toBeVisible();
    await expect(rootNode.getByRole("link", { name: t.result.source })).toBeVisible();
    await expect(rootNode.getByText(t.result.otherContract)).toHaveCount(0);

    const childNode = nodes.nth(1);
    await expect(childNode.getByText(t.result.otherContract)).toBeVisible();
    await expect(childNode.getByText(t.result.labelsSameCode)).toBeVisible();
    await expect(childNode.getByText(t.result.draft)).toBeVisible();
    await expect(childNode).not.toContainText("Soroswap");
    await expect(childNode.getByRole("link")).toHaveCount(0);
  });

  test("a standalone permission for an unlisted contract shows draft and same-code caution with no project name", async ({ page }) => {
    await open(page);
    await read(page, preimageWithAddress(ALICE, invocationJson(send(TOKEN)), 4242));
    const permissions = page.locator(".permissions");
    await expect(permissions.getByText(t.result.otherContract)).toBeVisible();
    await expect(permissions.getByText(t.result.labelsSameCode)).toBeVisible();
    await expect(permissions.getByText(t.result.draft)).toBeVisible();
    await expect(permissions).not.toContainText("Soroswap");
    await expect(permissions.getByRole("link")).toHaveCount(0);
  });
});

test.describe("token marks in the sentence (WEB-6)", () => {
  test("unverified token, known Stellar asset, and unknown Stellar asset", async ({ page, net }) => {
    const customAsset = `MYTKN:${BOB}`;
    const customSac = assetContractId(customAsset, PUBLIC);
    if (!customSac) throw new Error("bad custom asset");
    asset(net.ledger, customSac, customAsset);

    await open(page);

    // 1. Unverified token shows inline mark and short contract ID in the sentence.
    await read(page, envelope([invokeOp(send(TOKEN))]));
    await expect(page.getByTestId("sentence")).toContainText(`25 POOL (unverified, ${short4(TOKEN)})`);

    // 2. Known Stellar asset (USDC in tokens.json) keeps clean symbol in the sentence.
    await read(page, envelope([invokeOp(send(USDC_SAC))]));
    await expect(page.getByTestId("sentence")).toHaveText(sentence("25 USDC"));

    // 3. Unknown Stellar asset (not in tokens.json) shows its short issuer in the sentence.
    await read(page, envelope([invokeOp(send(customSac))]));
    await expect(page.getByTestId("sentence")).toContainText("25 MYTKN");
    await expect(page.getByTestId("sentence")).toContainText(short(BOB));
  });
});

test.describe("Add trustline shows the asset with the raw call closed (WEB-9)", () => {
  test("trust displays code and issuer in both sentence and fields while raw call stays closed", async ({ page }) => {
    await open(page);
    await read(page, envelope([invokeOp({ contract: USDC_SAC, fn: "trust", args: [addr(ALICE)] })]));
    const raw = page.locator("li > details.raw");
    await expect(raw).not.toHaveAttribute("open", "");
    await expect(page.getByTestId("sentence")).toContainText("USDC");
    await expect(page.getByTestId("sentence")).toContainText(short(USDC_ISSUER));
    const lines = page.locator(".strip .lines");
    await expect(lines).toContainText("USDC");
    await expect(lines).toContainText(USDC_ISSUER);
  });
});

test.describe("copy as plain text", () => {
  const clipboard = async (page: Page, accept: boolean): Promise<void> => {
    await page.addInitScript((permitted) => {
      const writeText = (text: string): Promise<void> => {
        if (!permitted) return Promise.reject(new Error("not permitted"));
        document.documentElement.dataset["copied"] = text;
        return Promise.resolve();
      };
      Object.defineProperty(navigator, "clipboard", { value: { writeText } });
    }, accept);
  };
  const status = (page: Page) => page.locator(".result .actions").getByRole("status");
  const copy = (page: Page): Promise<void> => page.getByRole("button", { name: t.result.copy }).click();

  test("the copied text has each caution of the page and names no other project", async ({ page, net }) => {
    await clipboard(page, true);
    const imitation = `USDC:${BOB}`;
    const sac = assetContractId(imitation, PUBLIC);
    if (!sac) throw new Error("bad asset");
    asset(net.ledger, sac, imitation);
    await open(page);
    for (const { call, caution } of [
      { call: send(sac), caution: /does not come from/ },
      { call: send(TOKEN), caution: new RegExp(t.result.otherContract.slice(0, 40)) },
      { call: send(sac, CAROL), caution: /approval from/ },
      { call: send(contract(99)), caution: /Check that the network/ },
    ]) {
      await read(page, envelope([invokeOp(call, [authEntry("source_account", invocationJson(call))])]));
      const shown = page.locator(".strip .gaps li");
      await expect(shown.filter({ hasText: caution })).toBeVisible();
      await expect(status(page)).toBeEmpty(); // the message for the last result is gone
      await copy(page);
      await expect(status(page)).toHaveText(t.result.copied);
      const copied = await page.locator("html").getAttribute("data-copied") ?? "";
      for (const text of await shown.allTextContents()) expect(copied).toContain(text);
      expect(copied).not.toContain("Soroswap");
    }
  });

  test("the page says when the browser does not permit the copy", async ({ page }) => {
    await clipboard(page, false);
    await open(page);
    await read(page, envelope([invokeOp(send(TOKEN))]));
    await copy(page);
    await expect(status(page)).toHaveText(t.result.copyFailed);
  });
});
