/**
 * The axis orders that are committed, in `data/epsg/axis-orders.txt`: a line with
 * their source, and one for each run of codes with the same order. The SQL files of
 * PROJ that they come from are 2 MB, and only read by `npm run update:epsg`.
 */
import type { AxisOrder } from "./axis-orders.ts";
import { extractText, readExtract, readRuns } from "./code-runs.ts";

function isOrder(text: string): text is AxisOrder {
  return text === "east-north" || text === "north-east";
}

/** The text of the extract. */
export function axisOrderExtract(orders: ReadonlyMap<number, AxisOrder>, source: string): string {
  return extractText(source, [], orders);
}

/** What {@link axisOrderExtract} has written. */
export function readAxisOrderExtract(text: string): {
  readonly source: string;
  readonly orders: ReadonlyMap<number, AxisOrder>;
} {
  const { source, lines, firstLine } = readExtract(text, "the axis orders");
  return { source, orders: readRuns(lines, firstLine, isOrder) };
}
