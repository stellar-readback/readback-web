// A label file is for the code. The page names a project only for a contract in the review of the file.
import { StrKey } from "@stellar/stellar-sdk";
import type { InvocationView } from "stellar-readback";
import { describe, expect, it } from "vitest";
import { sha256 } from "../../../readback-core/tests/helpers/build.ts";
import { EXAMPLES } from "../../lib/examples.ts";
import { labelSource } from "../../lib/label-source.ts";
import { LABELS, PHRASES } from "../../lib/labels.ts";
import { LOCALES, MESSAGES } from "../../lib/messages.ts";
import { gaps } from "../../lib/present.ts";
import { readExample } from "../../lib/reader.ts";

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

// Scaffold for WEB-7
describe("the permission list", () => {
  it.todo("a permission below a call shows the status");
  it.todo("a permission that is signed alone shows the status");
});
