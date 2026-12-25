/** The version of WMS that all functions of these packages read and write. */
export const SUPPORTED_VERSION = "1.3.0";

/**
 * Is thrown for a document of a version of WMS that the function does not read.
 * {@link parseAnyCapabilities} reads 1.3.0, 1.1.1 and 1.1.0, and the others only 1.3.0,
 * apart from the service exceptions of 1.1.0 and 1.1.1, which {@link parseException} reads.
 *
 * A server that has several versions gives the one that the request asks for,
 * with `VERSION=1.3.0`.
 */
export class UnsupportedVersionError extends Error {
  override readonly name = "UnsupportedVersionError";
  /** The version that the document says it has, if it says one. */
  readonly version: string | undefined;

  /**
   * @param version - The version that the document says it has, if it says one.
   * @param supported - The versions that can be read, for the message.
   */
  constructor(version: string | undefined, supported: string = SUPPORTED_VERSION) {
    const found = version === undefined ? "This version of WMS" : `WMS ${version}`;
    super(`${found} is not supported, only WMS ${supported}`);
    this.version = version;
  }
}
