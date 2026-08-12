import { globSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { defaultOptions, withOverrides } from "./normalize.ts";
import type { NormalizeOptions } from "./normalize.ts";
import { formatTable, hashPrompt, toJsonLine } from "./hash.ts";
import type { PromptRecord } from "./hash.ts";

export type Cli = {
  patterns: string[];
  jsonl: boolean;
  width: number;
  options: NormalizeOptions;
};

const USAGE = [
  "usage: phash [options] <files...>",
  "",
  "options:",
  "  --jsonl              stream one JSON record per line",
  "  --width <n>          short hash width (default 12, min 6)",
  "  --fold-case          lowercase the body before hashing",
  "  --keep-front-matter  hash the YAML front matter block too",
  "  --no-collapse        keep repeated spaces and blank lines",
  "  --help               print this text",
].join("\n");

export function parseArgs(argv: string[]): Cli {
  const cli: Cli = {
    patterns: [],
    jsonl: false,
    width: 12,
    options: { ...defaultOptions },
  };
  const overrides: Partial<NormalizeOptions> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--jsonl") {
      cli.jsonl = true;
    } else if (arg === "--fold-case") {
      overrides.foldCase = true;
    } else if (arg === "--keep-front-matter") {
      overrides.dropFrontMatter = false;
    } else if (arg === "--no-collapse") {
      overrides.collapseWhitespace = false;
    } else if (arg === "--width") {
      i += 1;
      const parsed = Number.parseInt(argv[i] ?? "", 10);
      cli.width = Number.isFinite(parsed) ? parsed : 12;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      cli.patterns.push(arg);
    }
  }
  cli.options = withOverrides(cli.options, overrides);
  return cli;
}

export function expand(patterns: string[]): string[] {
  const files: string[] = [];
  for (const pattern of patterns) {
    const matches = globSync(pattern).sort();
    if (matches.length === 0) {
      files.push(pattern);
    } else {
      files.push(...matches);
    }
  }
  return [...new Set(files)];
}

export function main(argv: string[]): number {
  if (argv.includes("--help")) {
    console.log(USAGE);
    return 0;
  }
  if (argv.length === 0) {
    console.log(USAGE);
    return 2;
  }
  let cli: Cli;
  try {
    cli = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  const files = expand(cli.patterns);
  if (files.length === 0) {
    console.error("no prompt files matched");
    return 1;
  }
  const records: PromptRecord[] = [];
  for (const file of files) {
    records.push(hashPrompt(file, readFileSync(file, "utf8"), cli.options, cli.width));
  }
  if (cli.jsonl) {
    for (const record of records) {
      console.log(toJsonLine(record));
    }
  } else {
    console.log(formatTable(records));
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
