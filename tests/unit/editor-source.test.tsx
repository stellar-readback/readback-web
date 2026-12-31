// @vitest-environment jsdom
// WEB-29: the label editor names a project only for a contract listed in its review
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrKey } from "@stellar/stellar-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256 } from "../../../readback-core/tests/helpers/build.ts";
import { specFromText } from "../../lib/draft.ts";
import { loadInterfaces } from "../../lib/interfaces.ts";
import { LABELS } from "../../lib/labels.ts";
import { MESSAGES } from "../../lib/messages.ts";

const INTERFACES = await loadInterfaces();
const PAIR = Object.entries(LABELS).find(([, file]) => file.review.name === "Soroswap pair token");
if (!PAIR) throw new Error("Soroswap pair token label file is missing");
const [PAIR_HASH, PAIR_FILE] = PAIR;
const PAIR_SPEC = INTERFACES[PAIR_HASH] ?? [];
const LISTED = PAIR_FILE.review.contracts[0] ?? "";
const UNLISTED = StrKey.encodeContract(Buffer.from(sha256("an unlisted contract with pair wasm"), "hex"));

vi.mock("stellar-readback/rpc", () => ({
  createRpcResolver: () => ({
    contract: async (id: string) => {
      if (id === UNLISTED || id === LISTED) {
        return { kind: "wasm" as const, wasmHash: PAIR_HASH, spec: specFromText(PAIR_SPEC) };
      }
      return { kind: "unresolved" as const, reason: "contract_unresolved" as const };
    },
    token: async () => [],
  }),
}));

const { Editor } = await import("../../components/Editor.tsx");

afterEach(cleanup);

describe("label editor contract selection (WEB-29)", () => {
  const e = MESSAGES.en.editor;

  it("does not select a project name when loading an unlisted contract with the same Wasm hash", async () => {
    render(<Editor />);
    const choose = screen.getByLabelText(e.choose) as HTMLSelectElement;
    // Pick a different project first so a stale selection cannot pass by accident.
    const otherHash = Object.keys(LABELS).find((hash) => hash !== PAIR_HASH) ?? "";
    fireEvent.change(choose, { target: { value: otherHash } });
    await waitFor(() => {
      expect(choose.value).toBe(otherHash);
    });

    fireEvent.change(screen.getByLabelText(e.own), { target: { value: UNLISTED } });
    fireEvent.click(screen.getByRole("button", { name: e.load }));

    await waitFor(() => {
      expect(screen.getByText(new RegExp(PAIR_HASH))).toBeTruthy();
    });
    expect(choose.value).toBe("");
  });

  it("selects the project name when loading a contract listed in the review", async () => {
    render(<Editor />);
    const choose = screen.getByLabelText(e.choose) as HTMLSelectElement;
    const otherHash = Object.keys(LABELS).find((hash) => hash !== PAIR_HASH) ?? "";
    fireEvent.change(choose, { target: { value: otherHash } });

    fireEvent.change(screen.getByLabelText(e.own), { target: { value: LISTED } });
    fireEvent.click(screen.getByRole("button", { name: e.load }));

    await waitFor(() => {
      expect(choose.value).toBe(PAIR_HASH);
    });
  });
});
