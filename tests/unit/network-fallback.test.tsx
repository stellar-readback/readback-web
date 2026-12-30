// @vitest-environment jsdom
// WEB-2: when RPC fails on contract resolution, show both the raw call and the network error
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrKey } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addr, envelope, i128, invocationJson, invokeOp, preimageWithAddress, sha256, USDC_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { Checker } from "../../components/Checker.tsx";
import { MESSAGES } from "../../lib/messages.ts";
import { change } from "../../lib/settings.ts";

const ALICE = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("alice-web2"), "hex"));
const BOB = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("bob-web2"), "hex"));
const t = MESSAGES.en;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  change({ locale: "en", network: "mainnet" });
});

describe("network error fallback shows raw call alongside error (WEB-2)", () => {
  it("shows every raw argument and the network error for a pasted transaction when RPC is down", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("RPC offline")));
    const tx = envelope([invokeOp({ contract: USDC_SAC, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(250_000_000)] })], ALICE);

    render(<Checker />);
    fireEvent.change(screen.getByLabelText(t.check.field), { target: { value: tx } });
    fireEvent.click(screen.getByRole("button", { name: t.check.button }));

    const region = await screen.findByRole("region", { name: t.result.title });
    expect(document.body.textContent).toContain(t.problems.network);
    expect(region.textContent).toContain(t.result.notExplained);
    expect(region.textContent).not.toContain(t.result.explained);
    for (const part of [USDC_SAC, "transfer", ALICE, BOB, "250000000"]) {
      expect(region.textContent).toContain(part);
    }
  });

  it("shows raw arguments and the network error for a standalone permission when RPC is down", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("RPC offline")));
    const preimage = preimageWithAddress(ALICE, invocationJson({ contract: USDC_SAC, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(99_000_000)] }), 4242);

    render(<Checker />);
    fireEvent.change(screen.getByLabelText(t.check.field), { target: { value: preimage } });
    fireEvent.click(screen.getByRole("button", { name: t.check.button }));

    const region = await screen.findByRole("region", { name: t.result.title });
    expect(document.body.textContent).toContain(t.problems.network);
    for (const part of [USDC_SAC, "transfer", ALICE, BOB, "99000000"]) {
      expect(region.textContent).toContain(part);
    }
  });
});
