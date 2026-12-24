/** The version of WMS that these packages read and write. */
export const SUPPORTED_VERSION = "1.3.0";

/**
 * Is thrown for a document of another version of WMS than 1.3.0. Those are
 * defined by DTDs and not by XML Schemas, and are not supported. Only the service
 * exceptions of 1.1.0 and 1.1.1 are read, by {@link parseException}.
 *
 * A server that has several versions gives the one that the request asks for,
 * with `VERSION=1.3.0`.
 */
export class UnsupportedVersionError extends Error {
  override readonly name = "UnsupportedVersionError";
  /** The version that the document says it has, if it says one. */
  readonly version: string | undefined;

  /** @param version - The version that the document says it has, if it says one. */
  constructor(version: string | undefined) {
    const found = version === undefined ? "This version of WMS" : `WMS ${version}`;
    super(`${found} is not supported, only WMS ${SUPPORTED_VERSION}`);
    this.version = version;
  }
}
