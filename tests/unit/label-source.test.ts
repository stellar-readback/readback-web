// @vitest-environment jsdom
// A label file is for the code. The page names a project only for a contract in the review of the file.
import { createElement } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { StrKey } from "@stellar/stellar-sdk";
import type { AuthEntryView, InvocationView } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "../../../readback-core/tests/helpers/build.ts";
import { Result } from "../../components/Result.tsx";
import { EXAMPLES } from "../../lib/examples.ts";
import { labelSource } from "../../lib/label-source.ts";
import { LABELS, PHRASES, type Review } from "../../lib/labels.ts";
import { LOCALES, MESSAGES } from "../../lib/messages.ts";
import { gaps } from "../../lib/present.ts";
import { type Reading, readExample } from "../../lib/reader.ts";

afterEach(cleanup);

const OTHER = StrKey.encodeContract(Buffer.from(sha256("a contract that is in no review"), "hex"));
const REVIEWS = Object.values(LABELS).map(({ review }) => review);

describe("the name of the project", () => {
  it.each(REVIEWS.map((review) => [review.name, review] as const))("%s: only for a contract in the list", (_name, review) => {
    expect(review.contracts.length).toBeGreaterThan(0);
    for (const id of review.contracts) expect(labelSource(id, review)).toEqual({ kind: "listed", review });
    // The answer has no name and no link, so a component cannot show them.
    expect(labelSource(OTHER, review)).toEqual({ kind: "same_code", status: review.status });
  });

  it("each contract with labels in an example is in the list", async () => {
    let found = 0;
    for (const example of EXAMPLES) {
      const outcome = await readExample(example);
      if (!outcome.ok) throw new Error(outcome.problem);
      for (const [id, review] of outcome.reading.sources) {
        found++;
        expect(labelSource(id, review).kind).toBe("listed");
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});

describe.each(Object.keys(LOCALES) as (keyof typeof LOCALES)[])("the caution in %s", (locale) => {
  const view: InvocationView = { contract: OTHER, functionName: "f", raw: [], described: true, intent: "Send tokens", fields: [], omitted: 0 };
  const t = MESSAGES[locale];
  const pack = PHRASES[locale];
  const [review] = REVIEWS;
  if (!pack || !review) throw new Error("the label data is missing");
  it("is the first one for the same code in another contract", () => {
    expect(gaps({ ...view, omitted: 1 }, t, pack, labelSource(OTHER, review))).toEqual([t.result.otherContract, t.result.omitted(1)]);
  });
  it("is not there for a contract in the list", () => {
    expect(gaps(view, t, pack, { kind: "listed", review })).toEqual([]);
  });
});

// WEB-7: status and labelSource inside authorization trees (nested permission below a call and standalone auth preimage)
describe("the permission list", () => {
  const t = MESSAGES.en.result;
  const LISTED = StrKey.encodeContract(Buffer.from(sha256("a listed contract"), "hex"));
  const REVIEW: Review = {
    name: "Example project",
    contracts: [LISTED],
    status: "draft",
    source: { url: "https://example.com/source", evidence: { note: "" } },
  };
  const describedCall = (contract: string): Extract<InvocationView, { described: true }> => ({
    contract,
    functionName: "transfer",
    raw: [{ label: "amount", value: "250000000" }],
    described: true,
    intent: "Send tokens",
    fields: [{ label: "Amount", value: "25 POOL" }],
    omitted: 0,
  });
  const visible = (container: HTMLElement): string => {
    const copy = container.cloneNode(true) as HTMLElement;
    for (const raw of copy.querySelectorAll("details")) raw.remove();
    return copy.textContent;
  };
  const permissionSection = (): HTMLElement =>
    screen.getByRole("heading", { name: t.permissions }).closest("section") as HTMLElement;

  it("a permission below a call shows draft status and project name only for a listed contract", () => {
    const entry: AuthEntryView = {
      credentials: "address_v2",
      authorizer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      expirationLedger: 5000,
      addressNotSigned: false,
      root: {
        invocation: describedCall(LISTED),
        children: [{ invocation: describedCall(OTHER), children: [] }],
      },
    };
    const reading: Reading = {
      transaction: {
        source: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
        conditions: {
          fee: { maximum: "100", maximumXlm: "0.00001", payer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF" },
          memo: { kind: "none" },
          time: { notBefore: null, notAfter: null },
          ledgers: { first: null, before: null },
          sequence: { number: "1", minimum: null, minimumAge: "0", minimumLedgerGap: 0 },
          extraSigners: [],
        },
        operations: [{ index: 0, type: "invokeHostFunction", source: null, invocation: describedCall(LISTED), auth: [entry] }],
      },
      sources: new Map<string, Review>([[LISTED, REVIEW], [OTHER, REVIEW]]),
    };
    render(createElement(Result, { reading }));

    const section = permissionSection();
    const items = within(section).getAllByRole("listitem");
    expect(items.length).toBe(2);

    const rootNode = items[0]?.querySelector(":scope > .node") as HTMLElement;
    expect(visible(rootNode)).toContain(t.labels(REVIEW.name));
    expect(visible(rootNode)).toContain(t.draft);
    expect(within(rootNode).getByRole("link", { name: t.source }).getAttribute("href")).toBe(REVIEW.source.url);
    expect(visible(rootNode)).not.toContain(t.otherContract);

    const childNode = items[1]?.querySelector(":scope > .node") as HTMLElement;
    expect(visible(childNode)).toContain(t.otherContract);
    expect(visible(childNode)).toContain(t.labelsSameCode);
    expect(visible(childNode)).toContain(t.draft);
    expect(childNode.innerHTML).not.toContain(REVIEW.name);
    expect(childNode.innerHTML).not.toContain(REVIEW.source.url ?? "");
    expect(within(childNode).queryByRole("link")).toBeNull();
  });

  it("a permission that is signed alone shows draft status and source for listed and unlisted contracts", () => {
    const listedEntry: AuthEntryView = {
      credentials: "address_v2",
      authorizer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      expirationLedger: 5000,
      addressNotSigned: false,
      root: { invocation: describedCall(LISTED), children: [] },
    };
    render(createElement(Result, { reading: { entry: listedEntry, sources: new Map([[LISTED, REVIEW]]) } }));
    const listedSection = permissionSection();
    expect(visible(listedSection)).toContain(t.labels(REVIEW.name));
    expect(visible(listedSection)).toContain(t.draft);
    expect(within(listedSection).getByRole("link", { name: t.source }).getAttribute("href")).toBe(REVIEW.source.url);
    expect(visible(listedSection)).not.toContain(t.otherContract);

    cleanup();

    const unlistedEntry: AuthEntryView = {
      credentials: "address_v2",
      authorizer: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      expirationLedger: 5000,
      addressNotSigned: false,
      root: { invocation: describedCall(OTHER), children: [] },
    };
    render(createElement(Result, { reading: { entry: unlistedEntry, sources: new Map([[OTHER, REVIEW]]) } }));
    const unlistedSection = permissionSection();
    expect(visible(unlistedSection)).toContain(t.otherContract);
    expect(visible(unlistedSection)).toContain(t.labelsSameCode);
    expect(visible(unlistedSection)).toContain(t.draft);
    expect(unlistedSection.innerHTML).not.toContain(REVIEW.name);
    expect(within(unlistedSection).queryByRole("link")).toBeNull();
  });
});
