# phash-prompt-hasher

Stable SHA-256 hashes for prompt bodies. Normalization runs before hashing, so reflowed whitespace, stripped front matter, and trailing spaces do not move the digest.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 'prompts/*.md'
```

```
prompts/archive-digest.md  1f9c0a6d8b74  312 bytes
prompts/log-summary.md     8b1d4e77c0a2  198 bytes
```

The same run as JSON lines, one record per prompt:

```sh
node --experimental-strip-types src/cli.ts --jsonl 'prompts/*.md' > hashes.jsonl
```

```json
{"path":"prompts/log-summary.md","bytes":212,"body_hash":"8b1d4e77c0a2f0d6e3a9b7c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708","short_hash":"8b1d4e77c0a2","normalized_bytes":198,"fold_case":false}
```

## How it works

Each file is read once and passed through the normalizer: line endings become `\n`, an optional YAML front matter block is removed, trailing spaces are trimmed, and runs of spaces and repeated blank lines are squeezed. The result is hashed with SHA-256 from `node:crypto` and printed as hex. Two prompts that differ only in formatting collapse to one digest, which is what makes archive comparisons across releases meaningful.

## Options

| Flag | Default | Effect |
| --- | --- | --- |
| `--jsonl` | off | emit one JSON record per line instead of a table |
| `--width <n>` | 12 | short hash width, clamped to 6..64 |
| `--fold-case` | off | lowercase the body before hashing |
| `--keep-front-matter` | off | hash the front matter block as well |
| `--no-collapse` | off | keep repeated spaces and blank lines |

## Output format

Table mode prints three columns: path, short hash, normalized byte count. JSONL mode prints the full record including the untruncated `body_hash`, so two archives can be compared field by field with `jq` or a short script.

Exit codes: `0` on success, `1` when no file matched, `2` on bad flags or missing arguments.

## Project layout

```
src/normalize.ts   normalization rules
src/hash.ts        digest, record shaping, table output
src/cli.ts         argument parsing, glob expansion, streaming
tests/hash.test.ts node:test coverage
```

## Development and tests

```sh
npm test
```

The suite runs on the Node 22 type-stripping loader; there is no build step and no runtime dependency.

## Limitations and license

Hashing is content-only: paths are recorded but never mixed into the digest, so a renamed file keeps its hash. Released under the MIT license; see `LICENSE`.
