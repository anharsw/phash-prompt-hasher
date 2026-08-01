export type NormalizeOptions = {
  collapseWhitespace: boolean;
  stripTrailingSpaces: boolean;
  foldCase: boolean;
  dropFrontMatter: boolean;
};

export const defaultOptions: NormalizeOptions = {
  collapseWhitespace: true,
  stripTrailingSpaces: true,
  foldCase: false,
  dropFrontMatter: true,
};

const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n?/;

export function stripFrontMatter(text: string): string {
  const match = FRONT_MATTER.exec(text);
  return match ? text.slice(match[0].length) : text;
}

export function trimLineEnds(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n");
}

export function squeezeSpaces(text: string): string {
  return text.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n");
}

export function normalizeBody(
  text: string,
  options: NormalizeOptions = defaultOptions,
): string {
  let out = text.replace(/\r\n?/g, "\n");
  if (options.dropFrontMatter) {
    out = stripFrontMatter(out);
  }
  if (options.stripTrailingSpaces) {
    out = trimLineEnds(out);
  }
  if (options.collapseWhitespace) {
    out = squeezeSpaces(out);
  }
  if (options.foldCase) {
    out = out.toLowerCase();
  }
  return out.trim();
}

export function withOverrides(
  base: NormalizeOptions,
  overrides: Partial<NormalizeOptions>,
): NormalizeOptions {
  return { ...base, ...overrides };
}
