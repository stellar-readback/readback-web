// @vitest-environment jsdom
// WEB-10: show the fee, memo, time limits and preconditions in three languages
import { cleanup, render } from "@testing-library/react";
import { xdr } from "@stellar/stellar-sdk";
import { readTransaction } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { ALICE, BOB, CAROL, context, type Json, paymentOp } from "../../../readback-core/tests/helpers/build.ts";
import { Result } from "../../components/Result.tsx";
import type { Locale } from "../../lib/messages.ts";
import type { Reading } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";

const HASH = "ab".repeat(32);

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

function visible(): string {
  const copy = document.body.cloneNode(true) as HTMLElement;
  for (const raw of copy.querySelectorAll("details")) raw.remove();
  return copy.textContent;
}

async function renderTx(txOverrides: Record<string, Json> = {}): Promise<string> {
  const encoded = xdr.TransactionEnvelope.fromJson({
    tx: {
      tx: {
        source_account: ALICE,
        fee: 100,
        seq_num: "1",
        cond: "none",
        memo: "none",
        operations: [paymentOp(BOB, "10000000")],
        ext: "v0",
        ...txOverrides,
      },
      signatures: [],
    },
  }).toXdr("base64");
  const reading: Reading = {
    transaction: await readTransaction(encoded, context()),
    network: "mainnet",
    sources: new Map(),
  };
  render(<Result reading={reading} />);
  return visible();
}

describe("the conditions (WEB-10)", () => {
  it("each type of memo is shown clearly", async () => {
    const text = await renderTx({ memo: { text: "invoice-42" } });
    expect(text).toContain("invoice-42");

    cleanup();
    const maxU64 = "18446744073709551615";
    const idText = await renderTx({ memo: { id: maxU64 } });
    expect(idText).toContain(maxU64);

    cleanup();
    const hashText = await renderTx({ memo: { hash: HASH } });
    expect(hashText).toContain(HASH);

    cleanup();
    const returnText = await renderTx({ memo: { return: HASH } });
    expect(returnText).toContain(HASH);
    expect(returnText).not.toBe(hashText);
  });

  it("no memo is said clearly", async () => {
    const text = await renderTx({ memo: "none" });
    expect(text).toMatch(/no memo/i);
  });

  it("a fee-bump transaction shows the outer fee, inner fee and who pays it", async () => {
    const encoded = xdr.TransactionEnvelope.fromJson({
      tx_fee_bump: {
        tx: {
          fee_source: CAROL,
          fee: "500000",
          inner_tx: {
            tx: {
              tx: {
                source_account: ALICE,
                fee: 200,
                seq_num: "1",
                cond: "none",
                memo: "none",
                operations: [paymentOp(BOB, "10000000")],
                ext: "v0",
              },
              signatures: [],
            },
          },
          ext: "v0",
        },
        signatures: [],
      },
    }).toXdr("base64");
    const reading: Reading = {
      transaction: await readTransaction(encoded, context()),
      network: "mainnet",
      sources: new Map(),
    };
    render(<Result reading={reading} />);
    const text = visible();
    expect(text).toContain(CAROL);
    expect(text).toContain("0.05 XLM");
    expect(text).toContain("0.00002 XLM");
  });

  it("no time limit is said clearly, and bounded time limits and extra signers are shown", async () => {
    const noLimit = await renderTx({ cond: "none" });
    expect(noLimit).toMatch(/no time limit/i);

    cleanup();
    const signer = xdr.SignerKey.signerKeyTypeEd25519(new Uint8Array(32).fill(2)).toJson() as Json;
    const bounded = await renderTx({
      cond: {
        v2: {
          time_bounds: { min_time: "1700000000", max_time: "1700003600" },
          ledger_bounds: { min_ledger: 100, max_ledger: 200 },
          min_seq_num: null,
          min_seq_age: "0",
          min_seq_ledger_gap: 0,
          extra_signers: [signer],
        },
      },
    });
    expect(bounded).not.toMatch(/no time limit/i);
    expect(bounded).toContain("2023");
    expect(bounded).toContain(BOB);
  });

  it.each<[Locale, RegExp, RegExp]>([
    ["en", /no memo/i, /no time limit/i],
    ["es", /sin memo/i, /sin l[ií]mite de tiempo/i],
    ["fr", /aucun m[eé]mo|sans m[eé]mo/i, /aucune limite de temps|sans limite de temps/i],
  ])("each text is in three languages: %s", async (locale, memoPattern, timePattern) => {
    change({ locale });
    const text = await renderTx();
    expect(text).toMatch(memoPattern);
    expect(text).toMatch(timePattern);
  });
});
