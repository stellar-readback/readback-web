// @vitest-environment jsdom
// PRD R5, R9, R11, S3: say clearly what is not known, near the sentence and in the permission list
import { cleanup, render, screen, within } from "@testing-library/react";
import type { AuthEntryView, InvocationView } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { Permissions, Strip } from "../../components/Call.tsx";
import { PHRASES, type Review } from "../../lib/labels.ts";
import { type Locale, MESSAGES } from "../../lib/messages.ts";
import { change } from "../../lib/settings.ts";

afterEach(cleanup);
const t = MESSAGES.en.result;
const CONTRACT = `C${"A".repeat(55)}`;
type Described = Extract<InvocationView, { described: true }>;
const view = (more: Partial<Described> = {}): Described => ({
  contract: CONTRACT, functionName: "transfer", raw: [{ label: "amount", value: "250000000" }], described: true,
  intent: "Send tokens", fields: [{ label: "Amount", value: "25 POOL" }], omitted: 0, ...more,
});
const entry = (root: InvocationView, child?: InvocationView): AuthEntryView => ({
  credentials: "address_v2", authorizer: "G", expirationLedger: 1, addressNotSigned: false,
  root: { invocation: root, children: child ? [{ invocation: child, children: [] }] : [] },
});
/** The text that a person sees with the full call closed. */
function visible(): string {
  const copy = document.body.cloneNode(true) as HTMLElement;
  for (const raw of copy.querySelectorAll("details")) raw.remove();
  return copy.textContent;
}
const UNVERIFIED = { fields: [{ label: "Amount", value: "25 USDC", unverified: true }] };
const FAKE_ISSUER = "GAAQEAYEAUDAOCAJBIFQYDIOB4IBCEQTCQKRMFYYDENBWHA5DYPSABOV";
const IMITATION = { fields: [{ label: "Amount", value: `25 USDC:${FAKE_ISSUER}` }] };

describe("near the sentence", () => {
  it("a known call has no caution", () => {
    render(<Strip view={view()} />);
    expect(visible()).toContain(t.allKnown);
  });
  it.each<[string, Partial<Described>, string]>([
    ["list items with no label", { unshownItems: 3 }, t.unshown(3)],
    ["one list item with no label", { unshownItems: 1 }, t.unshown(1)],
    ["parameters with no label", { omitted: 2 }, t.omitted(2)],
    ["a name that the token contract gives", UNVERIFIED, t.unverified("25 USDC")],
    ["an amount with no scale", { fields: [{ label: "Amount", value: "5 (raw units)", unscaled: true }] }, t.unscaled],
    ["an asset with a known name from another account", IMITATION, t.otherIssuer("USDC", "circle.com")],
  ])("%s", (_name, more, caution) => {
    render(<Strip view={view(more)} />);
    expect(visible()).toContain(caution);
    expect(visible()).not.toContain(t.allKnown);
  });
  it("a call that is not explained says so", () => {
    render(<Strip view={{ contract: CONTRACT, functionName: "x", raw: [], described: false, reason: "no_descriptor", reasonText: "" }} />);
    expect(visible()).toContain(t.notExplained);
    expect(visible()).toContain(t.unexplained);
  });
});

describe("the source of the labels", () => {
  const review = (contracts: string[], status: Review["status"] = "draft"): Review =>
    ({ name: "Example project", contracts, status, source: { url: "https://example.com/source", evidence: { note: "" } } });
  const OTHER = `C${"B".repeat(55)}`;

  it("a contract in the review: the name, the link and the draft note", () => {
    render(<Strip view={view()} review={review([OTHER, CONTRACT])} />);
    expect(visible()).toContain(t.labels("Example project"));
    expect(visible()).toContain(t.draft);
    expect(screen.getByRole("link", { name: t.source }).getAttribute("href")).toBe("https://example.com/source");
    expect(visible()).toContain(t.allKnown);
    expect(visible()).not.toContain(t.otherContract);
  });

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("the same code in another contract: a caution, no name and no link, in %s", (locale) => {
    change({ locale });
    try {
      const own = MESSAGES[locale].result;
      render(<Strip view={view()} review={review([OTHER])} />);
      expect(visible()).toContain(own.otherContract);
      expect(visible()).toContain(own.labelsSameCode);
      expect(visible()).toContain(own.draft);
      expect(visible()).not.toContain(own.allKnown);
      expect(document.body.innerHTML).not.toContain("Example project");
      expect(document.body.innerHTML).not.toContain("example.com");
      expect(screen.queryByRole("link")).toBeNull();
    } finally {
      change({ locale: "en" });
    }
  });

  it("reviewed labels for another contract keep the caution, with no draft note", () => {
    render(<Strip view={view()} review={review([OTHER], "reviewed")} />);
    expect(visible()).toContain(t.otherContract);
    expect(visible()).not.toContain(t.draft);
  });
});

// A permission can hold a call that the transaction itself does not show. Its cautions must be there too.
describe.each<["root" | "child"]>([["root"], ["child"]])("in the permission list, for the %s", (place) => {
  const show = (more: Partial<Described>) => {
    render(<Permissions entries={[place === "root" ? entry(view(more)) : entry(view(), view(more))]} />);
    const section = screen.getByRole("heading", { name: t.permissions }).closest("section") as HTMLElement;
    expect(within(section).getAllByRole("listitem").length).toBeGreaterThan(0);
  };
  it("list items with no label", () => {
    show({ unshownItems: 3 });
    expect(visible()).toContain(t.unshown(3));
  });
  it("a name that the token contract gives", () => {
    show(UNVERIFIED);
    expect(visible()).toContain(t.unverified("25 USDC"));
  });
  it("an amount with no scale", () => {
    show({ fields: [{ label: "Amount", value: "5 (raw units)", unscaled: true }] });
    expect(visible()).toContain(t.unscaled);
  });
  it("an asset with a known name from another account", () => {
    show(IMITATION);
    expect(visible()).toContain(t.otherIssuer("USDC", "circle.com"));
  });
  it("parameters with no label", () => {
    show({ omitted: 2 });
    expect(visible()).toContain(t.omitted(2));
  });
});

describe("failed token or label sources (WEB-3)", () => {
  it.each<[Locale, RegExp, RegExp]>([
    ["en", /could not|failed/i, /scale|token/i],
    ["es", /no se pudo|fall[oó]|error/i, /escala|token/i],
    ["fr", /impossible|n['’]a pas pu|[eé]chou[eé]/i, /[eé]chelle|jeton|token/i],
  ])("a failed token request shows a scale-failure message in %s", (locale, failurePattern, topicPattern) => {
    change({ locale });
    try {
      const own = MESSAGES[locale].result;
      render(<Strip view={view({ fields: [{ label: "Amount", value: "250000000 (raw units)", unscaled: true, tokenFailed: true }] })} />);
      const text = visible();
      expect(text).not.toContain(own.allKnown);
      expect(text).toMatch(failurePattern);
      expect(text).toMatch(topicPattern);
    } finally {
      change({ locale: "en" });
    }
  });

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("descriptor_source_failed shows its translated reason in %s", (locale) => {
    change({ locale });
    try {
      const expected = PHRASES[locale]?.reasons["descriptor_source_failed"] ?? "";
      expect(expected.trim()).not.toBe("");
      render(<Strip view={{ contract: CONTRACT, functionName: "x", raw: [], described: false, reason: "descriptor_source_failed", reasonText: "" }} />);
      expect(visible()).toContain(expected);
    } finally {
      change({ locale: "en" });
    }
  });
});

describe("accurate counts for hidden members and fields outside a list (WEB-4)", () => {
  it("unshownMembers shows a caution and omits allKnown", () => {
    render(<Strip view={view({ unshownMembers: 2 })} />);
    const text = visible();
    expect(text).not.toContain(t.allKnown);
    expect(text).toMatch(/2/);
  });

  it("outsideFields equal to omitted does not report missing values and keeps allKnown", () => {
    render(<Strip view={view({ omitted: 14, outsideFields: 14 })} />);
    const text = visible();
    expect(text).not.toContain(t.omitted(14));
    expect(text).toContain(t.allKnown);
  });

  it("omitted minus outsideFields reports only unlabelled parameters", () => {
    render(<Strip view={view({ omitted: 16, outsideFields: 14 })} />);
    const text = visible();
    expect(text).toContain(t.omitted(2));
    expect(text).not.toContain(t.omitted(16));
    expect(text).not.toContain(t.allKnown);
  });
});

describe("token marks and unknown issuers in the sentence (WEB-6)", () => {
  const USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

  it("an unverified token shows the unverified mark and short contract ID in the sentence", () => {
    render(<Strip view={view({
      fields: [
        { label: "Amount", value: "25 POOL", unverified: true, tokenContract: CONTRACT },
        { label: "Recipient", value: FAKE_ISSUER },
      ],
    })} />);
    const sentenceText = screen.getByTestId("sentence").textContent;
    expect(sentenceText).toContain("unverified");
    expect(sentenceText).toContain(`${CONTRACT.slice(0, 4)}…${CONTRACT.slice(-4)}`);
  });

  it("a known Stellar asset keeps a clean symbol in the sentence", () => {
    render(<Strip view={view({
      fields: [
        { label: "Amount", value: `25 USDC:${USDC_ISSUER}` },
        { label: "Recipient", value: FAKE_ISSUER },
      ],
    })} />);
    const sentenceText = screen.getByTestId("sentence").textContent;
    expect(sentenceText).toContain("25 USDC");
    expect(sentenceText).not.toContain(USDC_ISSUER.slice(0, 5));
    expect(sentenceText).not.toContain("unverified");
  });

  it("a Stellar asset not in the known token list shows its short issuer in the sentence", () => {
    render(<Strip view={view({
      fields: [
        { label: "Amount", value: `25 MYTKN:${FAKE_ISSUER}` },
        { label: "Recipient", value: USDC_ISSUER },
      ],
    })} />);
    const sentenceText = screen.getByTestId("sentence").textContent;
    expect(sentenceText).toContain("25 MYTKN");
    expect(sentenceText).toMatch(new RegExp(`${FAKE_ISSUER.slice(0, 4)}.*${FAKE_ISSUER.slice(-4)}`));
  });
});

describe("Add trustline names the asset in the sentence and fields (WEB-9)", () => {
  const USDC_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

  it("shows code and issuer in both sentence and fields with the raw call closed", () => {
    render(<Strip view={view({
      intent: "Add trustline",
      assetLabel: `USDC:${USDC_ISSUER}`,
      fields: [{ label: "Account", value: FAKE_ISSUER }],
    })} />);
    const sentenceText = screen.getByTestId("sentence").textContent;
    expect(sentenceText).toContain("USDC");
    expect(sentenceText).toMatch(new RegExp(`${USDC_ISSUER.slice(0, 4)}.*${USDC_ISSUER.slice(-4)}`));
    const fieldsText = document.querySelector("dl.lines")?.textContent ?? "";
    expect(fieldsText).toContain("USDC");
    expect(fieldsText).toContain(USDC_ISSUER);
    expect(visible()).toContain(USDC_ISSUER);
  });
});

describe("delegate accounts on permissions (WEB-12)", () => {
  const DELEGATE_A = "GBBM6BKZPEHWYO3E3YKREDPQXMS4VK35YLNU7NFBRI26RAN7GI5POFBB";
  const DELEGATE_B = "GC2BKLYOOYPDEFJKLKY6FNNRQMGFLVHJKQRGNSSRRGSMPGF32LHCQVGF";
  const NESTED = "GD5DJQDDBKGAYNEAXU562HYGOOSYAEOO6AS53PZXBOZGCP5M2OPGMZV3";

  it.each<[Locale]>([["en"], ["es"], ["fr"]])("renders delegate accounts below the authorizer in %s", (locale) => {
    change({ locale });
    try {
      const delegated: AuthEntryView = {
        credentials: "address_with_delegates",
        authorizer: FAKE_ISSUER,
        expirationLedger: 5000,
        addressNotSigned: false,
        delegates: [
          { address: DELEGATE_A, delegates: [{ address: NESTED, delegates: [] }] },
          { address: DELEGATE_B, delegates: [] },
        ],
        root: { invocation: view(), children: [] },
      };
      render(<Permissions entries={[delegated]} />);
      const text = visible();
      expect(text).toContain(FAKE_ISSUER);
      expect(text).toContain(DELEGATE_A);
      expect(text).toContain(DELEGATE_B);
      expect(text).toContain(NESTED);
    } finally {
      change({ locale: "en" });
    }
  });
});

describe("distinct sentences for lending pool actions (WEB-13)", () => {
  it.each<[Locale]>([["en"], ["es"], ["fr"]])("Borrow and Supply render different sentences in %s", (locale) => {
    change({ locale });
    try {
      const supplyView = view({
        intent: "Use a lending pool",
        fields: [
          { label: "Action 1", value: "Supply" },
          { label: "Amount 1", value: "10 USDC" },
        ],
      });
      const borrowView = view({
        intent: "Use a lending pool",
        fields: [
          { label: "Action 1", value: "Borrow" },
          { label: "Amount 1", value: "10 USDC" },
        ],
      });
      render(<Strip view={supplyView} />);
      const supplySentence = screen.getByTestId("sentence").textContent;
      cleanup();
      render(<Strip view={borrowView} />);
      const borrowSentence = screen.getByTestId("sentence").textContent;
      expect(supplySentence).not.toBe(borrowSentence);
      expect(supplySentence).toContain("10 USDC");
      expect(borrowSentence).toContain("10 USDC");
    } finally {
      change({ locale: "en" });
    }
  });
});
