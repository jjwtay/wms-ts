import type { ServiceExceptionReport } from "@wms-ts/wms130";
import { XmlDataError } from "@xmlez/adapter";
import { describe, expect, expectTypeOf, it } from "vitest";

import { parseCapabilities, ServerExceptionError } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";

const report = (attributes: string, exceptions: string): string =>
  `<ServiceExceptionReport ${attributes}>${exceptions}</ServiceExceptionReport>`;

function errorOf(read: () => unknown): unknown {
  try {
    read();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe.each(ADAPTERS)("a server that answers with an exception, with %s", (_name, adapter) => {
  it.each([`version="1.3.0" xmlns="http://www.opengis.net/ogc"`, `version="1.1.1"`])(
    "throws what it says: %s",
    (attributes) => {
      const xml = report(
        attributes,
        `<ServiceException code="Down">\n Maintenance \n</ServiceException><ServiceException>Try later</ServiceException>`,
      );
      const error = errorOf(() => parseCapabilities(xml, adapter));
      expect(error).toBeInstanceOf(ServerExceptionError);
      expect(error).toBeInstanceOf(XmlDataError);
      expect(error).toMatchObject({
        name: "ServerExceptionError",
        message:
          "/ServiceExceptionReport: the server reports an error: Down: Maintenance; Try later",
        reason: "the server reports an error: Down: Maintenance; Try later",
        report: { ServiceException: [{ code: "Down" }, {}] },
      });
      expectTypeOf<ServerExceptionError["report"]>().toEqualTypeOf<ServiceExceptionReport>();
    },
  );

  it("says so when there is no text", () => {
    expect(() => parseCapabilities(report("", ""), adapter)).toThrow(
      "the server reports an error, and does not say which",
    );
  });

  it("does not change what another document throws", () => {
    expect(errorOf(() => parseCapabilities("<html/>", adapter))).toBeInstanceOf(XmlDataError);
  });
});
