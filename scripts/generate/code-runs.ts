/**
 * Codes that follow each other with the same value, as the extracts in `data/epsg/` have
 * them: `2000-2035 east-north`.
 */
export interface CodeRun<T> {
  readonly first: number;
  readonly last: number;
  readonly value: T;
}

const SOURCE = "# Source: ";

/** The runs in `values`, sorted by code. */
export function codeRunsOf<T>(values: ReadonlyMap<number, T>): readonly CodeRun<T>[] {
  const runs: CodeRun<T>[] = [];
  for (const [code, value] of [...values].toSorted(([a], [b]) => a - b)) {
    const previous = runs.at(-1);
    if (previous !== undefined && previous.last === code - 1 && previous.value === value) {
      runs[runs.length - 1] = { ...previous, last: code };
    } else {
      runs.push({ first: code, last: code, value });
    }
  }
  return runs;
}

/** An extract: its source, other `comments`, and a line for each run of `values`. */
export function extractText(
  source: string,
  comments: readonly string[],
  values: ReadonlyMap<number, string>,
): string {
  const runs = codeRunsOf(values).map(
    ({ first, last, value }) => `${first === last ? first : `${first}-${last}`} ${value}`,
  );
  return `${[`${SOURCE}${source}`, ...comments.map((one) => `# ${one}`), ...runs].join("\n")}\n`;
}

/** What {@link extractText} has written. `what` names it in an error. */
export function readExtract(
  text: string,
  what: string,
): {
  readonly source: string;
  readonly comments: readonly string[];
  /** The lines of the runs, and the number of the first. */
  readonly lines: readonly string[];
  readonly firstLine: number;
} {
  const [first = "", ...rest] = text.trimEnd().split("\n");
  if (!first.startsWith(SOURCE)) {
    throw new Error(`The extract of ${what} has no source`);
  }
  const lines = rest.filter((line) => !line.startsWith("# "));
  const comments = rest.slice(0, rest.length - lines.length).map((line) => line.slice(2));
  return { source: first.slice(SOURCE.length), comments, lines, firstLine: comments.length + 2 };
}

/** The value of each code in `lines`, where `isValue` says what a value can be. */
export function readRuns<T extends string>(
  lines: readonly string[],
  firstLine: number,
  isValue: (text: string) => text is T,
): Map<number, T> {
  const values = new Map<number, T>();
  let previous = -1;
  for (const [index, line] of lines.entries()) {
    const [, start, end = start, value = ""] = /^(\d+)(?:-(\d+))? (.+)$/.exec(line) ?? [];
    if (!isValue(value) || Number(start) <= previous || Number(end) < Number(start)) {
      throw new Error(`Line ${firstLine + index} is not one of codes: "${line}"`);
    }
    for (let code = Number(start); code <= Number(end); code += 1) {
      values.set(code, value);
    }
    previous = Number(end);
  }
  return values;
}
