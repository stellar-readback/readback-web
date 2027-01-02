// @vitest-environment jsdom
// WEB-23: facts about extreme values, beside the value
import { cleanup, render } from "@testing-library/react";
import { type InvocationView, type Line, readTransaction } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { addr, ALICE, authEntry, BOB, credentials, envelope, i128, invocationJson, invokeOp, XLM_SAC } from "../../../readback-core/tests/helpers/build.ts";
import { Lines } from "../../components/Call.tsx";
import { Result } from "../../components/Result.tsx";
import { exampleResolver, EXAMPLES } from "../../lib/examples.ts";
import { findFacts, findLedgerFact, ReadTime } from "../../lib/facts.ts";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import { readExample } from "../../lib/reader.ts";
import { change } from "../../lib/settings.ts";
import { NETWORKS } from "../../lib/networks.ts";

afterEach(() => { cleanup(); change({ locale: "en" }); });
const NOW = Date.parse("2026-06-01T00:00:00Z");
const PAST = "2026-05-31T23:59:59Z";

describe("which facts", () => {
  it.each<[string, Line, number | null, string[]]>([
    ["0", { label: "Min. received", value: "0 X", extreme: "zero" }, NOW, ["zero"]],
    ["the largest number", { label: "Allowance", value: "9 X", extreme: "largest" }, NOW, ["no_practical_limit"]],
    ["a time in the past", { label: "Deadline", value: PAST }, NOW, ["in_the_past"]],
    ["a time in the future", { label: "Deadline", value: "2026-06-01T00:00:01Z" }, NOW, []],
    ["a time in the past, when the transaction already ran", { label: "Deadline", value: PAST }, null, []],
    ["a normal value", { label: "Amount", value: "5 X" }, NOW, []],
    ["a token name in the form of a time", { label: "Amount", value: PAST, unverified: true }, NOW, []],
  ])("%s", (_name, line, now, expected) => {
    expect(findFacts(line, now)).toEqual(expected);
  });
});

describe("on the page", () => {
  it.each<Locale>(["en", "es", "fr"])("each fact is beside its value: %s", (locale) => {
    change({ locale });
    render(
      <ReadTime value={NOW}>
        <Lines translate lines={[{ label: "A", value: "0 X", extreme: "zero" }, { label: "B", value: "9 X", extreme: "largest" }, { label: "C", value: PAST }]} />
      </ReadTime>,
    );
    const { facts } = MESSAGES[locale].result;
    const rows = [...document.querySelectorAll("dd")].map((row) => row.textContent);
    expect(rows[0]).toContain(facts.zero);
    expect(rows[1]).toContain(facts.no_practical_limit);
    expect(rows[2]).toContain(facts.in_the_past);
  });

  it("a payment of 0 through a contract, and a time limit that is over", async () => {
    const xdr = envelope([invokeOp({ contract: XLM_SAC, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(0)] })]);
    const transaction = await readTransaction(xdr, {
      networkPassphrase: NETWORKS.mainnet.networkPassphrase, resolver: exampleResolver, descriptors: { find: async () => null },
    });
    transaction.conditions.time.notAfter = String(NOW / 1000 - 1);
    const reading = { transaction, sources: new Map() };
    render(<Result reading={{ ...reading, readAt: NOW }} />);
    const { facts } = MESSAGES.en.result;
    const described = (transaction.operations[0]?.invocation as InvocationView).described;
    expect(described).toBe(true);
    expect(document.body.textContent).toContain(facts.zero);
    expect(document.body.textContent).toContain(facts.in_the_past);
    cleanup();
    render(<Result reading={reading} />); // already ran
    expect(document.body.textContent).not.toContain(facts.in_the_past);
  });

  it("the examples have no time in the past, by the clock of today", async () => {
    for (const example of EXAMPLES) {
      const outcome = await readExample(example);
      if (outcome.ok) render(<Result reading={{ ...outcome.reading, readAt: Date.now() }} />);
    }
    expect(document.body.textContent).not.toContain(MESSAGES.en.result.facts.in_the_past);
  });
});

describe("end ledger facts (WEB-23)", () => {
  it("findLedgerFact classifies past, equal, future (~5s/ledger), and unknown latestLedger", () => {
    expect(findLedgerFact(500, 1000)).toEqual({ kind: "past" });
    expect(findLedgerFact(1000, 1000)).toEqual({ kind: "past" });
    expect(findLedgerFact(1000 + 17_280, 1000)).toEqual({ kind: "approx", seconds: 86_400 });
    expect(findLedgerFact(500, null)).toBeNull();
    expect(findLedgerFact(18_280, null)).toBeNull();
  });

  it.each<Locale>(["en", "es", "fr"])("shows end-ledger facts for Expires (ledger) and permission expiration in %s", async (locale) => {
    change({ locale });
    const makeTx = async (ledgerNum: number) => {
      const call = {
        contract: XLM_SAC,
        fn: "approve",
        args: [addr(ALICE), addr(BOB), i128(100_000_000), { u32: ledgerNum }],
      };
      const xdr = envelope([invokeOp(call, [authEntry(credentials.v2(ALICE, ledgerNum), invocationJson(call))])]);
      return readTransaction(xdr, {
        networkPassphrase: NETWORKS.mainnet.networkPassphrase,
        resolver: exampleResolver,
        descriptors: { find: async () => null },
      });
    };

    const pastPattern: Record<Locale, RegExp> = {
      en: /in the past|already passed|has passed/i,
      es: /ya pasó|en el pasado/i,
      fr: /est passé|dans le passé|déjà passé/i,
    };
    const dayPattern: Record<Locale, RegExp> = {
      en: /about 1 day|~1 day/i,
      es: /1 día/i,
      fr: /1 jour/i,
    };

    // Past end ledger (500 <= 1000)
    const pastTx = await makeTx(500);
    render(<Result reading={{ transaction: pastTx, sources: new Map(), readAt: NOW, latestLedger: 1000 } as never} />);
    const pastText = document.body.textContent ?? "";
    expect(pastText).toMatch(pastPattern[locale]);
    expect(pastText).not.toMatch(/\bsafe(ly)?\b|\btrusted\b|verified contract/i);
    cleanup();

    // Future end ledger (1000 + 17280 ≈ 1 day)
    const futureTx = await makeTx(1000 + 17_280);
    render(<Result reading={{ transaction: futureTx, sources: new Map(), readAt: NOW, latestLedger: 1000 } as never} />);
    const futureText = document.body.textContent ?? "";
    expect(futureText).toMatch(dayPattern[locale]);
    expect(futureText).not.toMatch(pastPattern[locale]);
    expect(futureText).not.toMatch(/\bsafe(ly)?\b|\btrusted\b|verified contract/i);
    cleanup();

    // Unknown latestLedger (e.g. transaction already ran): shows neither past nor approx note
    render(<Result reading={{ transaction: pastTx, sources: new Map() }} />);
    const ranText = document.body.textContent ?? "";
    expect(ranText).not.toMatch(pastPattern[locale]);
    expect(ranText).not.toMatch(dayPattern[locale]);
  });
});
