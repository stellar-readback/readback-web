// @vitest-environment jsdom
// SPEC section 2 (rule 2) and section 7: say clearly what is not known, near the sentence and in the permission list
import { cleanup, render, screen, within } from "@testing-library/react";
import type { AuthEntryView, InvocationView } from "stellar-readback";
import { afterEach, describe, expect, it } from "vitest";
import { Permissions, Strip } from "../../components/Call.tsx";
import type { Review } from "../../lib/labels.ts";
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
