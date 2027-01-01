// PRD R17, R32: three languages, WCAG 2.2 AA, keyboard, 320 px, light and dark
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { addr, authEntry, credentials, envelope as envelopeFrom, i128, invocationJson, invokeOp, type Json, TOKEN, USDC_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { type Locale, LOCALES, MESSAGES } from "../../lib/messages.ts";
import { ALICE, BOB, expect, open, phrase, read, test } from "../helpers/page.ts";

const envelope = (operations: Json[]): string => envelopeFrom(operations, ALICE);
const locales = Object.keys(LOCALES) as Locale[];
const send = (token: string) => ({ contract: token, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(250_000_000)] as Json[] });
const CALL = envelope([invokeOp(send(USDC_SAC), [authEntry(credentials.v2(ALICE), invocationJson(send(TOKEN)))]), invokeOp(send(TOKEN))]);

async function axe(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(" ")}`));
}
const overflow = (page: Page): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const language = (page: Page) => page.locator("header select").first();

for (const locale of locales) {
  test.describe(LOCALES[locale], () => {
    const t = MESSAGES[locale];
    test("the page, the sentence and the labels use the language, and the choice stays", async ({ page }) => {
      await open(page);
      await language(page).selectOption(locale);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.check.title);
      await read(page, envelope([invokeOp(send(USDC_SAC))]));
      await expect(page.getByTestId("sentence")).toHaveText(phrase(locale, "Send tokens", { Amount: "25 USDC", Recipient: `${BOB.slice(0, 5)}…${BOB.slice(-5)}` }));
      await expect(page.getByRole("heading", { name: t.result.title })).toBeVisible();
      if (t.unreviewed) await expect(page.locator("footer")).toContainText(t.unreviewed);
      await page.reload();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.check.title);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    });

    for (const path of ["/", "/editor", "/learn"]) {
      test(`${path} has no accessibility error and fits the width`, async ({ page }) => {
        await open(page);
        await language(page).selectOption(locale);
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        if (path === "/") {
          await read(page, CALL);
          await expect(page.getByTestId("sentence")).toHaveCount(2);
          await page.evaluate(() => { for (const details of document.querySelectorAll("details")) details.open = true; });
        }
        expect(await axe(page)).toEqual([]);
        expect(await overflow(page)).toBeLessThanOrEqual(0);
      });
    }
  });
}

test("a screen reader can move to the sentence of each step", async ({ page }) => {
  await open(page);
  await read(page, CALL);
  await expect(page.getByTestId("sentence")).toHaveCount(2);
  const sentences = await page.getByTestId("sentence").allTextContents();
  for (const name of new Set(sentences)) {
    await expect(page.getByRole("heading", { name, exact: true, level: 3 }).first()).toBeVisible();
    await expect(page.getByRole("article", { name, exact: true }).first()).toBeVisible();
  }
});

test("a screen reader says that cautions come after the values, and names each full call", async ({ page }) => {
  const t = MESSAGES.en;
  await open(page);
  await page.getByRole("button", { name: t.check.example.swap, exact: true }).click();
  const step = page.getByRole("article");
  await expect(step).toHaveCount(1);
  const text = (await step.textContent()) ?? "";
  const ahead = text.indexOf(t.result.notesAhead(1));
  expect(ahead).toBeGreaterThan(-1);
  expect(ahead).toBeLessThan(text.indexOf("You pay"));
  await expect(page.locator(".node-sentence")).toHaveCount(2);
  expect(await page.locator("main").getByRole("heading", { level: 4 }).count()).toBe(2);
  await expect(page.locator("summary").first()).toHaveAccessibleName(`${t.result.raw} swap_exact_tokens_for_tokens`);
  await page.getByRole("button", { name: t.check.example.transfer, exact: true }).click();
  await expect(page.getByRole("article")).not.toContainText(t.result.caution);
});

test("an error message has no accessibility error and fits the width", async ({ page }) => {
  await open(page);
  await read(page, "hello");
  await expect(page.locator("#problem")).toHaveText(MESSAGES.en.problems.unknown);
  await expect(page.locator("#input")).toBeFocused();
  await expect(page.locator("#input")).toHaveAccessibleDescription(new RegExp(MESSAGES.en.problems.unknown.slice(0, 40)));
  expect(await axe(page)).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("light and dark have different colors", async ({ page }) => {
  const color = async (scheme: "light" | "dark"): Promise<number> => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    return page.evaluate(() => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("no canvas");
      context.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
      return (red + green + blue) / 3;
    });
  };
  expect(await color("light")).toBeGreaterThan(150);
  expect(await color("dark")).toBeLessThan(100);
});

// On macOS, WebKit requires Option+Tab (Alt+Tab) to move focus to links and buttons unless Full Keyboard Access is on.
const tabKey = (browserName: string, reverse = false): string => {
  const base = process.platform === "darwin" && browserName === "webkit" ? "Alt+Tab" : "Tab";
  return reverse ? `Shift+${base}` : base;
};

test.describe("with only the keyboard", () => {
  test("the skip link, the field, the button and the result", async ({ page, browserName }) => {
    const t = MESSAGES.en;
    const tab = tabKey(browserName);
    await open(page);
    await page.keyboard.press(tab);
    const skip = page.getByRole("link", { name: t.skip });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#content")).toBeFocused();
    await page.keyboard.press(tab);
    await expect(page.locator("#input")).toBeFocused();
    await page.keyboard.insertText(envelope([invokeOp(send(USDC_SAC))]));
    await page.keyboard.press(tab);
    await expect(page.getByRole("button", { name: t.check.button })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#reading")).toBeFocused();
    await page.keyboard.press(tabKey(browserName, true)); // back to the last example
    await expect(page.getByRole("button", { name: t.check.example.unknown })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByText(t.result.notExplained, { exact: true })).toBeVisible();
  });

  test("each control has a visible focus mark", async ({ page, browserName }) => {
    const tab = tabKey(browserName);
    for (const path of ["/", "/editor", "/learn"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const total = await page.locator("main :is(a[href], button, input, select, textarea, summary):visible").count();
      const seen: string[] = [];
      const hidden: string[] = [];
      for (let step = 0; step < Math.min(total + 8, 60); step++) {
        await page.keyboard.press(tab);
        const state = await page.evaluate(() => {
          const element = document.activeElement;
          if (!element || element === document.body) return null;
          const style = getComputedStyle(element);
          const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
          return { name: `${element.tagName} ${element.id || element.textContent.slice(0, 30)}`, marked: outline || style.boxShadow !== "none" };
        });
        if (!state) break;
        seen.push(state.name);
        if (!state.marked) hidden.push(state.name);
      }
      expect(seen.length).toBeGreaterThan(5);
      expect(hidden).toEqual([]);
    }
  });
});

test("#20: unknown path returns HTTP 404 and renders localized not-found page with keyboard link", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(MESSAGES.en.notFound.title);
  await expect(page.getByRole("link", { name: MESSAGES.en.notFound.link })).toHaveAttribute("href", "/");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("#21: page shows noscript explanation in three languages when JavaScript is off", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  // A text search of Playwright ignores the contents of noscript, so select the paragraphs.
  for (const locale of ["en", "es", "fr"] as const) {
    const text = page.locator(`noscript p[lang="${locale}"]`);
    await expect(text).toBeVisible();
    await expect(text).toHaveText(MESSAGES[locale].noscript);
  }
  await context.close();
});
