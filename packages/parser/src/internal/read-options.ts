import type { XmlReadOptions } from "@xmlez/adapter";

import type { ParseOptions } from "../types.js";

/**
 * The options of the generated parsers, from those of the public functions. Without an
 * `onReport` they are told not to make reports, which reads the same in less time.
 */
export function readOptions({ errors = "report", onReport }: ParseOptions = {}): XmlReadOptions {
  const emptyScalars = errors === "report" ? "absent" : "error";
  return onReport === undefined
    ? { errors: errors === "report" ? "ignore" : errors, emptyScalars }
    : { errors, onReport, emptyScalars };
}
