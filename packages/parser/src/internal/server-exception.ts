import type { ServiceExceptionReport } from "@wms-ts/wms130";
import { XmlDataError } from "@xmlez/adapter";

/** The code and the text of each exception in `report`. */
function textOf({ ServiceException = [] }: ServiceExceptionReport): string {
  return ServiceException.map(({ code, value }) =>
    [code, value.trim()].filter((part) => part !== undefined && part !== "").join(": "),
  )
    .filter((text) => text !== "")
    .join("; ");
}

/**
 * Is thrown when a server answers a request for its capabilities, or DescribeLayer, with
 * a service exception. The `reason` has what the server says. It is an `XmlDataError` of
 * `@xmlez/adapter`, as any other document is that was not asked for.
 */
export class ServerExceptionError extends XmlDataError {
  override readonly name = "ServerExceptionError";
  /** The answer, as {@link parseException} gives it. */
  readonly report: ServiceExceptionReport;

  /** @param report - The answer. */
  constructor(report: ServiceExceptionReport) {
    const text = textOf(report);
    super(
      "/ServiceExceptionReport",
      text === ""
        ? "the server reports an error, and does not say which"
        : `the server reports an error: ${text}`,
    );
    this.report = report;
  }
}
