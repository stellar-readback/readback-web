// PRD S4, S6, S7 and Constraints WEB-L1 to WEB-L6: rules that the source files must follow
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SKIP = new Set(["node_modules", ".next", ".git", "tests", "dist", "out", "public", "coverage"]);

const files = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !SKIP.has(entry.name))
  .flatMap((entry) => readdirSync(join(ROOT, entry.name), { recursive: true, encoding: "utf8" }).map((name) => join(entry.name, name)))
  .filter((name) => /\.(ts|tsx|js|jsx|mjs)$/.test(name));
const read = (name: string): string => readFileSync(join(ROOT, name), "utf8");
const having = (pattern: RegExp): string[] => files.filter((name) => pattern.test(read(name)));

it("has the three pages", () => {
  const pages = files.filter((name) => /(^|\/)page\.tsx$/.test(name));
  expect(pages.some((name) => /app\/(\([^)]*\)\/|\[[^\]]*\]\/)*page\.tsx$/.test(name))).toBe(true);
  expect(pages.some((name) => name.includes("editor/"))).toBe(true);
  expect(pages.some((name) => name.includes("learn/"))).toBe(true);
});

it("puts no HTML text into the page", () => {
  expect(files.length).toBeGreaterThan(0);
  expect(having(/dangerouslySetInnerHTML|\.innerHTML\s*=|insertAdjacentHTML|document\.write\(/)).toEqual([]);
});

it("has no server route or server action that could receive a transaction", () => {
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((name) => /(^|\/)route\.(ts|js)$/.test(name) || /(^|\/)pages\/api\//.test(name))).toEqual([]);
  expect(having(/^\s*["']use server["']/m)).toEqual([]);
});

it("the README exists and does not say safe, trusted or verified contract", () => {
  expect(existsSync(join(ROOT, "README.md"))).toBe(true);
  expect(read("README.md")).not.toMatch(/\btrusted contract\b|\bverified contract\b|\bis safe\b/i);
});
