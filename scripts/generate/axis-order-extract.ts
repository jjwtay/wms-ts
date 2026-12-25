/**
 * The axis orders that are committed, in `data/epsg/axis-orders.txt`: a line with
 * their source, and one for each run of codes with the same order. The SQL files of
 * PROJ that they come from are 2 MB, and only read by `npm run update:epsg`.
 */
import type { AxisOrder } from "./axis-orders.ts";

const SOURCE = "# Source: ";
const LINE = /^(\d+)(?:-(\d+))? (east-north|north-east)$/;

function isOrder(text: string | undefined): text is AxisOrder {
  return text === "east-north" || text === "north-east";
}

/** The text of the extract. */
export function axisOrderExtract(orders: ReadonlyMap<number, AxisOrder>, source: string): string {
  const lines = [`${SOURCE}${source}`];
  let last = -1;
  for (const [code, order] of [...orders].toSorted(([a], [b]) => a - b)) {
    if (code <= last) {
      continue;
    }
    last = code;
    while (orders.get(last + 1) === order) {
      last += 1;
    }
    lines.push(`${code === last ? code : `${code}-${last}`} ${order}`);
  }
  return `${lines.join("\n")}\n`;
}

/** What {@link axisOrderExtract} has written. */
export function readAxisOrderExtract(text: string): {
  readonly source: string;
  readonly orders: ReadonlyMap<number, AxisOrder>;
} {
  const [first = "", ...lines] = text.trimEnd().split("\n");
  if (!first.startsWith(SOURCE)) {
    throw new Error("The extract of the axis orders has no source");
  }
  const orders = new Map<number, AxisOrder>();
  let previous = -1;
  for (const [index, line] of lines.entries()) {
    const [, start, end = start, order] = LINE.exec(line) ?? [];
    if (!isOrder(order) || Number(start) <= previous || Number(end) < Number(start)) {
      throw new Error(`Line ${index + 2} is not one of codes: "${line}"`);
    }
    for (let code = Number(start); code <= Number(end); code += 1) {
      orders.set(code, order);
    }
    previous = Number(end);
  }
  return { source: first.slice(SOURCE.length), orders };
}
