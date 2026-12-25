import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseCapabilities, parseException } from "../src/index.js";
import { readOptions } from "../src/internal/read-options.js";
import { ADAPTERS } from "./helpers/adapters.js";

const FILE = new URL("./fixtures/third-party/owslib/geoserver.xml", import.meta.url);

/** Capabilities with a wrong number, an empty number, an unknown element and a layer without a title. */
const BROKEN = readFileSync(FILE, "utf8")
  .replace(/<westBoundLongitude>[^<]*/, "<westBoundLongitude>west")
  .replace("</Service>", "<LayerLimit/><Other/><MaxWidth>wide</MaxWidth></Service>")
  .replace("<Layer>", "<Layer><Layer><Name>a</Name></Layer>");

const ignored = (): void => {};

// No result can show this, only the time that it takes.
it("asks for no reports when nobody listens to them", () => {
  expect(readOptions()).toEqual({ errors: "ignore", emptyScalars: "absent" });
  expect(readOptions({ errors: "report" })).toEqual({ errors: "ignore", emptyScalars: "absent" });
});

it("asks for reports when there is an onReport", () => {
  expect(readOptions({ onReport: ignored })).toEqual({
    errors: "report",
    onReport: ignored,
    emptyScalars: "absent",
  });
});

it.each([undefined, ignored])("throws when it is asked to", (onReport) => {
  expect(readOptions({ errors: "throw", ...(onReport && { onReport }) })).toMatchObject({
    errors: "throw",
    emptyScalars: "error",
  });
});

describe.each(ADAPTERS)("with %s", (_name, adapter) => {
  it("reads broken capabilities the same with and without an onReport", () => {
    const reasons: string[] = [];
    const onReport = ({ reason }: { readonly reason: string }): void => void reasons.push(reason);
    const expected = parseCapabilities(BROKEN, adapter, { onReport });
    expect(reasons).toEqual(expect.arrayContaining(["invalid", "unknownElement"]));
    expect(parseCapabilities(BROKEN, adapter)).toEqual(expected);
    expect(() => parseCapabilities(BROKEN, adapter, { errors: "throw" })).toThrow();
  });

  it("reads a broken exception the same with and without an onReport", () => {
    const xml = `<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc" other="1"><Other/><ServiceException code="A">b</ServiceException></ServiceExceptionReport>`;
    expect(parseException(xml, adapter)).toEqual(
      parseException(xml, adapter, { onReport: ignored }),
    );
  });
});
