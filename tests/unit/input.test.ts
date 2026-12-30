// PRD S7: a secret key or a seed phrase is refused, and a real transaction is not
import { Keypair } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  addr, ALICE, APP, BOB, envelope, i128, invocationJson, invokeOp, type Json, legacyPreimage, paymentOp, preimageWithAddress, TOKEN,
} from "../../../readback-core/tests/helpers/build.ts";
import { pastedTexts } from "../../../readback-core/tests/helpers/public-cases.ts";
import { secretCases } from "../../../readback-core/tests/helpers/secret-cases.ts";
import { classifyInput } from "../../lib/input.ts";
import { MESSAGES } from "../../lib/messages.ts";
import { readText } from "../../lib/reader.ts";

const kind = (text: string): string => classifyInput(text).kind;
// The public test phrase of BIP-39 (entropy 7f7f…), and 24 words of its word list
const WORDS_12 = "legal winner thank year wave sausage worth useful legal winner thank yellow";
const WORDS_24 = `${WORDS_12.replace("yellow", "year")} wave sausage worth useful legal winner thank year wave sausage worth title`;

// readback-cli tests its copy of the rules with the same list (CLI-25).
it.each(secretCases())("the same answer as the command line tool: $name", ({ text, secret }) => {
  expect(kind(text) === "secret").toBe(secret);
});

describe("a secret key is refused", () => {
  const secret = Keypair.random().secret();
  it.each<[string, string]>([
    ["alone", secret],
    ["with space around it", `\n  ${secret}\t`],
    ["in groups of 4", secret.replace(/(.{4})/g, "$1 ")],
    ["on two lines", `${secret.slice(0, 28)}\n${secret.slice(28)}`],
    ["in a sentence", `my key is ${secret} please help`],
    ["divided by /", `${secret.slice(0, 28)}/${secret.slice(28)}`],
    ["divided by +", `${secret.slice(0, 28)}+${secret.slice(28)}`],
    ["after a colon", `secret:${secret}`],
    ["in quotation marks", `"${secret}"`],
    ["after a public key", `${ALICE} ${secret}`],
    ["with one wrong character", `${secret.slice(0, 30)}${secret[30] === "A" ? "B" : "A"}${secret.slice(31)}`],
  ])("%s", (_name, text) => {
    expect(kind(text)).toBe("secret");
  });

  it("for 200 different keys", () => {
    for (let i = 0; i < 200; i++) expect(kind(Keypair.random().secret())).toBe("secret");
  });
});

describe("a seed phrase is refused", () => {
  it.each<[string, string]>([
    ["12 words", WORDS_12],
    ["24 words", WORDS_24],
    ["capital letters", WORDS_12.toUpperCase()],
    ["one word on each line", WORDS_12.replaceAll(" ", "\n")],
    ["commas", WORDS_12.replaceAll(" ", ", ")],
    ["numbers", WORDS_12.split(" ").map((word, index) => `${index + 1}. ${word}`).join(" ")],
    ["after some text", `my words: ${WORDS_12}`],
  ])("%s", (_name, text) => {
    expect(kind(text)).toBe("secret");
  });
});

describe("other text", () => {
  it.each<[string, string, string]>([
    ["nothing", "", "empty"],
    ["only space", " \n\t ", "empty"],
    ["a hash", "0a".repeat(32), "hash"],
    ["a hash in capital letters with space around it", ` ${"AB".repeat(32)}\n`, "hash"],
    ["63 characters", "a".repeat(63), "unknown"],
    ["a public key", ALICE, "unknown"],
    ["a contract ID", APP, "unknown"],
    ["a word", "hello", "unknown"],
    ["base64 that is not a transaction", "AAAAAAAA", "unknown"],
  ])("%s", (_name, text, expected) => {
    expect(kind(text)).toBe(expected);
  });

  const call = invokeOp({ contract: TOKEN, fn: "transfer", args: [addr(ALICE), addr(BOB), i128(5)] });
  it("a transaction, also with line breaks", () => {
    const text = envelope([call]);
    expect(kind(text)).toBe("transaction");
    expect(kind(text.replace(/(.{64})/g, "$1\n"))).toBe("transaction");
  });

  it("the data of a permission, of the new type and of the old type", () => {
    const tree = invocationJson({ contract: TOKEN, fn: "transfer", args: [addr(ALICE)] });
    expect(kind(preimageWithAddress(ALICE, tree))).toBe("auth_preimage");
    expect(kind(legacyPreimage(tree))).toBe("auth_preimage");
  });
});

describe("a real transaction is not refused as a secret", () => {
  const pasted = pastedTexts();
  it("there are transactions and permissions", () => {
    expect(new Set(pasted.map((item) => item.kind)).size).toBe(2);
  });
  it.each(pasted)("$name ($kind)", (item) => {
    expect(kind(item.text)).toBe(item.kind);
  });

  // In base64, a zero byte group is "AAAA" and the bits 010010 are "S". So 0x12 before zeros gives "S" and then many "A".
  // This text has the form of a secret key, but its checksum is wrong, so no wallet can make such a key.
  const zeros = (lead: number): Json => ({ bytes: `${"00".repeat(lead)}12${"00".repeat(63 - lead)}` });
  const texts = [0, 1, 2].map((lead) => envelope([invokeOp({ contract: APP, fn: "store", args: [zeros(lead)] })]));
  it("one of the texts for the next test has S and 55 A", () => {
    expect(texts.filter((text) => /SA{55}/.test(text))).toHaveLength(1);
  });
  it("a transaction with many zero bytes", () => {
    expect(texts.map(kind)).toEqual(["transaction", "transaction", "transaction"]);
  });
});

describe("overly long input is refused quickly (WEB-20)", () => {
  it.each<[string, string]>([
    ["1,000,000 S characters", "S".repeat(1_000_000)],
    ["1,000,000 characters of repeated words", "word ".repeat(200_000)],
  ])("refuses %s in under 1 second with a clear problem", async (_name, huge) => {
    const start = performance.now();
    const result = classifyInput(huge);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(1000);
    expect(["too_long", "unknown"]).toContain(result.kind);

    const outcome = await readText(huge, "mainnet");
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(MESSAGES.en.problems[outcome.problem].trim()).not.toBe("");
  });

  it("still accepts a large valid transaction with 100 operations", () => {
    const big = envelope(Array.from({ length: 100 }, () => paymentOp(BOB, "10000000")));
    expect(kind(big)).toBe("transaction");
  });
});
