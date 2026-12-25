import type { BaseUrl, RequestOptions } from "../types.js";
import { requestQuery } from "./request-query.js";

/** The parameters of a request, by name, with values as they are written in the URL. */
export type Query = Readonly<Record<string, string | undefined>>;

export const encoded = (value: string | number | boolean): string =>
  encodeURIComponent(String(value));

/** `value` encoded, or `undefined` for a parameter that is left out. */
export function optional(value: string | number | undefined): string | undefined {
  return value === undefined ? undefined : encoded(value);
}

/** A list, with the commas in its items escaped and those between them not. */
export function list(items: readonly (string | number)[]): string {
  return items.map(encoded).join(",");
}

/** The name of a parameter as written in a URL, to compare: WMS ignores its case. */
function nameOf(parameter: string): string {
  const name = parameter.replace(/=.*$/s, "");
  try {
    return decodeURIComponent(name).toUpperCase();
  } catch {
    return name.toUpperCase();
  }
}

/**
 * The URL of a request to the server at `base`. What `base` has in its query is
 * kept as it is written, apart from the parameters that the request has too:
 * servers give URLs such as `http://example.com/wms?SERVICE=WMS&`.
 */
export function requestUrl(
  base: BaseUrl,
  request: string,
  query: Query,
  options: RequestOptions,
): string {
  const { params = {} } = options;
  const standard = { ...requestQuery(request, options), ...query };
  const vendor = Object.entries(params).map(
    ([name, value]) => `${encoded(name)}=${encoded(value)}`,
  );
  const replaced = new Set(vendor.map(nameOf));
  const own = [
    ...Object.entries(standard)
      .filter(([name, value]) => value !== undefined && !replaced.has(nameOf(name)))
      .map(([name, value]) => `${name}=${value}`),
    ...vendor,
  ];
  // The version of the request counts, with whichever name a version is in `base`.
  const names = new Set([...own.map(nameOf), "VERSION", "WMTVER"]);
  const [address = "", ...rest] = (typeof base === "string" ? base : base.href)
    .replace(/#.*$/s, "")
    .split("?");
  const kept = rest
    .join("?")
    .split("&")
    .filter((parameter) => parameter !== "" && !names.has(nameOf(parameter)));
  return `${address}?${[...kept, ...own].join("&")}`;
}
