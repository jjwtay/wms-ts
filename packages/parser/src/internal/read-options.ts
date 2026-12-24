import type { XmlReadOptions } from "@xmlez/adapter";

import type { ParseOptions } from "../types.js";

/** The generated parsers want an `onReport` with `errors: "report"`. */
const reportNothing = (): void => {};

/** The options of the generated parsers, from those of the public functions. */
export function readOptions({
  errors = "report",
  onReport = reportNothing,
}: ParseOptions = {}): XmlReadOptions {
  return { errors, onReport, emptyScalars: errors === "report" ? "absent" : "error" };
}
