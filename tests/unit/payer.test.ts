// @vitest-environment jsdom
// WEB-5: caution when the account that approves (authAddress) differs from the operation source
import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { StrKey } from "@stellar/stellar-sdk";
import type { InvocationView } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "../../../readback-core/tests/helpers/build.ts";
import { Result } from "../../components/Result.tsx";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import type { Reading } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";

const ALICE = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("alice-payer"), "hex"));
const BOB = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("bob-payer"), "hex"));
const CAROL = StrKey.encodeEd25519PublicKey(Buffer.from(sha256("carol-payer"), "hex"));
const CONTRACT = `C${"A".repeat(55)}`;

afterEach(() => {
  cleanup();
  change({ locale: "en", network: "mainnet" });
});

function visible(): string {
  const copy = document.body.cloneNode(true) as HTMLElement;
  for (const raw of copy.querySelectorAll("details")) raw.remove();
  return copy.textContent;
}

function makeReading(authAddress: string | undefined, opSource: string | null = null): Reading {
  const invocation: InvocationView = {
    contract: CONTRACT,
    functionName: "transfer",
    raw: [{ label: "amount", value: "250000000" }],
    described: true,
    intent: "Send tokens",
    fields: [{ label: "Amount", value: "25 XLM" }, { label: "Recipient", value: BOB }],
    omitted: 0,
    ...(authAddress === undefined ? {} : { authAddress }),
  };
  return {
    network: "mainnet",
    sources: new Map(),
    transaction: {
      source: ALICE,
      conditions: {
        fee: { maximum: "100", maximumXlm: "0.00001", payer: ALICE },
        memo: { kind: "none" },
        time: { notBefore: null, notAfter: null },
        ledgers: { first: null, before: null },
        sequence: { number: "1", minimum: null, minimumAge: "0", minimumLedgerGap: 0 },
        extraSigners: [],
      },
      operations: [{ index: 0, type: "invokeHostFunction", source: opSource, invocation, auth: [] }],
    },
  };
}

describe("the account that pays (WEB-5)", () => {
  it("the same account gives no caution (transaction source or operation source)", () => {
    render(createElement(Result, { reading: makeReading(ALICE, null) }));
    expect(visible()).toContain(MESSAGES.en.result.allKnown);

    cleanup();
    render(createElement(Result, { reading: makeReading(CAROL, CAROL) }));
    expect(visible()).toContain(MESSAGES.en.result.allKnown);
  });

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("a different account gives a caution in %s", (locale) => {
    change({ locale });
    const own = MESSAGES[locale].result;
    render(createElement(Result, { reading: makeReading(CAROL, null) }));
    const text = visible();
    expect(text).not.toContain(own.allKnown);
    expect(text).toContain(CAROL);
  });

  it("a rule with no auth does not say who pays", () => {
    render(createElement(Result, { reading: makeReading(undefined, null) }));
    expect(visible()).toContain(MESSAGES.en.result.allKnown);
  });
});
