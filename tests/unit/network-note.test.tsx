// @vitest-environment jsdom
// WEB-8: show the network in each result and clear the old result when the network changes
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BOB, envelope, paymentOp } from "../../../readback-core/tests/helpers/build.ts";
import { Checker } from "../../components/Checker.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import { change } from "../../lib/settings.ts";

const PAYMENT_XDR = envelope([paymentOp(BOB, "10000000")]);

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

async function submitPayment(locale: Locale = "en"): Promise<HTMLElement> {
  const t = MESSAGES[locale];
  const input = screen.getByLabelText(t.check.field);
  fireEvent.change(input, { target: { value: PAYMENT_XDR } });
  fireEvent.click(screen.getByRole("button", { name: t.check.button }));
  return screen.findByRole("region", { name: t.result.title });
}

describe("the network of a result", () => {
  it("is the network that the page used", async () => {
    change({ network: "testnet" });
    render(<Checker />);
    const testnetRegion = await submitPayment();
    expect(testnetRegion.textContent).toContain(MESSAGES.en.networks.testnet);
    expect(testnetRegion.textContent).not.toContain(MESSAGES.en.networks.mainnet);

    cleanup();
    change({ network: "mainnet" });
    render(<Checker />);
    const mainnetRegion = await submitPayment();
    expect(mainnetRegion.textContent).toContain(MESSAGES.en.networks.mainnet);
    expect(mainnetRegion.textContent).not.toContain(MESSAGES.en.networks.testnet);
  });

  it("an example shows mainnet even when testnet is selected", async () => {
    change({ network: "testnet" });
    render(<Checker />);
    fireEvent.click(screen.getByRole("button", { name: MESSAGES.en.check.example.transfer }));
    const region = await screen.findByRole("region", { name: MESSAGES.en.result.title });
    expect(region.textContent).toContain(MESSAGES.en.networks.mainnet);
    expect(region.textContent).not.toContain(MESSAGES.en.networks.testnet);
  });

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("is in three languages: %s", async (locale) => {
    change({ locale, network: "testnet" });
    render(<Checker />);
    const region = await submitPayment(locale);
    expect(region.textContent).toContain(MESSAGES[locale].networks.testnet);
  });

  it("clears the old result when the network changes", async () => {
    change({ network: "mainnet" });
    render(<Checker />);
    await submitPayment();
    expect(screen.getByRole("region", { name: MESSAGES.en.result.title })).toBeTruthy();

    act(() => {
      change({ network: "testnet" });
    });

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: MESSAGES.en.result.title })).toBeNull();
    });
  });
});
