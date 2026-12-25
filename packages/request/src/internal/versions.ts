import type { RequestOptions } from "../types.js";
import { optional } from "./url.js";

/** The names of 1.3.0 for the formats of exceptions, and those of 1.1.1 and 1.1.0. */
const EXCEPTIONS_1_1: ReadonlyMap<string, string> = new Map(
  ["XML", "INIMAGE", "BLANK"].map((name) => [name, `application/vnd.ogc.se_${name.toLowerCase()}`]),
);

/** Whether the request is of a version before 1.3.0. */
export function isOld({ version = "1.3.0" }: RequestOptions): boolean {
  return version !== "1.3.0";
}

/** The `EXCEPTIONS`, with the name that the version of the request has for them. */
export function exceptionsText(
  options: RequestOptions & { readonly exceptions?: string },
): string | undefined {
  const { exceptions } = options;
  if (options.version === "1.0.0") {
    return optional(exceptions === "XML" ? "WMS_XML" : exceptions);
  }
  const old = isOld(options) ? EXCEPTIONS_1_1.get(exceptions ?? "") : undefined;
  return optional(old ?? exceptions);
}

/** The version of SLD, which only requests of 1.3.0 have. */
export function sldVersion(options: RequestOptions): string | undefined {
  return isOld(options) ? undefined : "1.1.0";
}
