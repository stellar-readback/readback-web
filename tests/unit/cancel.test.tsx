// @vitest-environment jsdom
// WEB-21 (PRD B8): cancel an in-flight reading, abort the RPC signal, keep pasted text, and ignore late responses
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrKey } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addr, envelope, i128, invokeOp, sha256, USDC_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { Checker } from "../../components/Checker.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import { change } from "../../lib/settings.ts";

const ALICE = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("alice-web21"), "hex"));
const BOB = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("bob-web21"), "hex"));
const TX = envelope([invokeOp({ contract: USDC_SAC, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(10_000_000)] })], ALICE);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  change({ locale: "en", network: "mainnet" });
});

describe("cancel an in-flight reading (WEB-21)", () => {
  it.each<Locale>(["en", "es", "fr"])("has a non-empty cancel label in %s", (locale) => {
    const check = MESSAGES[locale].check as unknown as Record<string, unknown>;
    expect(typeof check["cancel"]).toBe("string");
    expect(String(check["cancel"]).trim()).not.toBe("");
  });

  it("shows a Cancel button while busy, aborts the RPC fetch, clears busy state, keeps text, and ignores late replies", async () => {
    const t = MESSAGES.en;
    const cancelLabel = (t.check as unknown as { cancel?: string }).cancel ?? "Cancel";

    const signals: (AbortSignal | null | undefined)[] = [];
    const resolvers: ((response: Response) => void)[] = [];
    let fetchCalls = 0;

    vi.stubGlobal("fetch", (_input: string | URL | Request, init?: RequestInit) => {
      fetchCalls++;
      signals.push(init?.signal);
      return new Promise<Response>((resolve, reject) => {
        resolvers.push(resolve);
        init?.signal?.addEventListener("abort", () => {
          reject(init.signal?.reason ?? new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });

    render(<Checker />);
    const input = screen.getByLabelText(t.check.field) as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: TX } });
    fireEvent.click(screen.getByRole("button", { name: t.check.button }));

    // Busy state is active and Cancel button is visible.
    const cancelButton = await screen.findByRole("button", { name: cancelLabel });
    expect(cancelButton).toBeTruthy();
    await waitFor(() => { expect(fetchCalls).toBeGreaterThan(0); });
    const callsBeforeCancel = fetchCalls;

    // Click Cancel: aborts signal, leaves busy state, keeps pasted text intact, shows no error/result.
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: cancelLabel })).toBeNull();
    });
    expect(signals.some((signal) => signal?.aborted)).toBe(true);
    expect(input.value).toBe(TX);
    expect(screen.getByRole("button", { name: t.check.button })).toBeTruthy();
    expect(screen.queryByRole("region", { name: t.result.title })).toBeNull();
    expect(document.querySelector("#problem")).toBeNull();

    // Even if a late response resolves after cancel, it must be ignored and no new RPC requests may start.
    await act(async () => {
      for (const resolve of resolvers) {
        resolve(Response.json({ jsonrpc: "2.0", id: 1, result: { entries: [], latestLedger: 1000 } }));
      }
      await Promise.resolve();
    });
    expect(fetchCalls).toBe(callsBeforeCancel);
    expect(screen.queryByRole("region", { name: t.result.title })).toBeNull();
    expect(document.querySelector("#problem")).toBeNull();
    expect(input.value).toBe(TX);
  });
});
