import { getTagName, type XmlAdapter, type XmlDocument } from "@xmlez/adapter";

import { checkVersion } from "./check-version.js";
import { parseException } from "./parse-exception.js";
import { parsedAdapter } from "./parsed-adapter.js";
import { ServerExceptionError } from "./server-exception.js";

/** Throws a `ServerExceptionError` when `document` is a service exception. */
export function throwException(document: XmlDocument, adapter: XmlAdapter): void {
  if (/^(?:.*:)?(?:ServiceExceptionReport|WMTException)$/.test(getTagName(document[0]))) {
    throw new ServerExceptionError(parseException("", parsedAdapter(adapter, document)));
  }
}

/**
 * Throws a `ServerExceptionError` when `document` is a service exception, and an
 * `UnsupportedVersionError` when it is capabilities of an older version of WMS.
 */
export function refuseException(document: XmlDocument, adapter: XmlAdapter): void {
  checkVersion(document);
  throwException(document, adapter);
}
