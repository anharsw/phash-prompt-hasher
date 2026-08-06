import { createHash } from "node:crypto";
import { defaultOptions, normalizeBody } from "./normalize.ts";
import type { NormalizeOptions } from "./normalize.ts";

export type PromptRecord = {
  path: string;
  bytes: number;
  body_hash: string;
  short_hash: string;
  normalized_bytes: number;
  fold_case: boolean;
};

export function digest(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
}

export function shortDigest(hex: string, width = 12): string {
  const requested = Number.isFinite(width) ? Math.trunc(width) : 12;
  const safe = Math.min(Math.max(requested, 6), hex.length);
  return hex.slice(0, safe);
}

export function hashPrompt(
  path: string,
  raw: string,
  options: NormalizeOptions = defaultOptions,
  width = 12,
): PromptRecord {
  const normalized = normalizeBody(raw, options);
  const full = digest(normalized);
  return {
    path,
    bytes: Buffer.byteLength(raw, "utf8"),
    body_hash: full,
    short_hash: shortDigest(full, width),
    normalized_bytes: Buffer.byteLength(normalized, "utf8"),
    fold_case: options.foldCase,
  };
}

export function toJsonLine(record: PromptRecord): string {
  return JSON.stringify(record);
}

export function formatTable(records: PromptRecord[]): string {
  if (records.length === 0) {
    return "no prompts matched";
  }
  const width = Math.max(...records.map((record) => record.path.length));
  return records
    .map(
      (record) =>
        `${record.path.padEnd(width)}  ${record.short_hash}  ${record.normalized_bytes} bytes`,
    )
    .join("\n");
}
