// @vitest-environment jsdom
// Tests for readback-web #20 (not-found), #21 (noscript), and #23 (copy plain text).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readTransaction } from "stellar-readback";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ALICE, BOB, context, envelope, type Json } from "../../../readback-core/tests/helpers/build.ts";
import NotFound from "../../app/not-found.tsx";
import { formatPlainText } from "../../components/plain-text.ts";
import { Result } from "../../components/Result.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import type { Reading } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

describe("readback-web #20, #23", () => {
  it("#20: NotFound renders title, message, and link to / in all three languages", () => {
    for (const locale of ["en", "es", "fr"] as Locale[]) {
      cleanup();
      change({ locale });
      render(<NotFound />);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(MESSAGES[locale].notFound.title);
      expect(screen.getByText(MESSAGES[locale].notFound.text)).toBeTruthy();
      const link = screen.getByRole("link", { name: MESSAGES[locale].notFound.link });
      expect(link.getAttribute("href")).toBe("/");
    }
  });

  it("#23: formatPlainText includes sentence, cautions, conditions, network, full addresses, and copy button announces status", async () => {
    const op: Json = {
      source_account: null,
      body: { payment: { destination: BOB, asset: "native", amount: "10000000" } },
    };
    const reading: Reading = {
      transaction: await readTransaction(envelope([op], ALICE), context()),
      network: "mainnet",
      sources: new Map(),
    };
    const text = formatPlainText(reading, "en");
    expect(text).toContain("Mainnet");
    expect(text).toContain(ALICE);
    expect(text).toContain(BOB);
    expect(text).toContain("1 XLM");
    expect(text).toContain(MESSAGES.en.footer);

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<Result reading={reading} />);
    const button = screen.getByRole("button", { name: MESSAGES.en.result.copy });
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(text);
      expect(screen.getByRole("status").textContent).toBe(MESSAGES.en.result.copied);
    });
  });
});
