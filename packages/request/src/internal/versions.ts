import type { RequestOptions } from "../types.js";
import { optional } from "./url.js";

/** The names of 1.3.0 for the formats of exceptions, and those of the versions before it. */
const OLD_EXCEPTIONS: ReadonlyMap<string, string> = new Map(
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
  const old = isOld(options) ? OLD_EXCEPTIONS.get(exceptions ?? "") : undefined;
  return optional(old ?? exceptions);
}

/** The version of SLD, which only requests of 1.3.0 have. */
export function sldVersion(options: RequestOptions): string | undefined {
  return isOld(options) ? undefined : "1.1.0";
}
