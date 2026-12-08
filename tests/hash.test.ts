import assert from "node:assert/strict";
import test from "node:test";
import { defaultOptions, normalizeBody } from "../src/normalize.ts";
import { digest, hashPrompt, shortDigest, toJsonLine } from "../src/hash.ts";
import { parseArgs } from "../src/cli.ts";

const SAMPLE = [
  "---",
  "title: log summary",
  "---",
  "",
  "Summarize the archive   log for the week.",
  "",
  "",
  "Keep it under ten lines.   ",
].join("\n");

test("front matter is removed before hashing", () => {
  const body = normalizeBody(SAMPLE);
  assert.ok(!body.includes("title: log summary"));
  assert.ok(body.startsWith("Summarize"));
});

test("trailing spaces and blank runs are squeezed", () => {
  assert.equal(normalizeBody("alpha   beta   \n\n\n\ngamma"), "alpha beta\n\ngamma");
});

test("line endings normalize to a single form", () => {
  assert.equal(normalizeBody("a\r\nb\rc"), "a\nb\nc");
});

test("front matter can be kept", () => {
  const body = normalizeBody(SAMPLE, { ...defaultOptions, dropFrontMatter: false });
  assert.ok(body.includes("title: log summary"));
});

test("fold case changes the digest", () => {
  const plain = hashPrompt("a.md", "Log Digest");
  const folded = hashPrompt("a.md", "Log Digest", {
    ...defaultOptions,
    foldCase: true,
  });
  assert.notEqual(plain.body_hash, folded.body_hash);
});

test("formatting edits keep the digest stable", () => {
  const a = hashPrompt("a.md", SAMPLE);
  const b = hashPrompt("a.md", SAMPLE.replace(/ +$/gm, "").replace(/\n{3,}/g, "\n\n"));
  assert.equal(a.body_hash, b.body_hash);
});

test("json line carries the full digest", () => {
  const record = hashPrompt("prompts/log-summary.md", "hello");
  const parsed = JSON.parse(toJsonLine(record)) as Record<string, unknown>;
  assert.equal(parsed.body_hash, digest("hello"));
  assert.equal(parsed.path, "prompts/log-summary.md");
});

test("short digest clamps narrow widths", () => {
  const hex = digest("prompt body");
  assert.equal(shortDigest(hex, 2).length, 6);
  assert.equal(shortDigest(hex, 500).length, 64);
});

test("cli defaults are stable", () => {
  const cli = parseArgs(["prompts/*.md"]);
  assert.equal(cli.jsonl, false);
  assert.equal(cli.width, 12);
  assert.equal(cli.options.foldCase, false);
});

test("unknown flags raise", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
