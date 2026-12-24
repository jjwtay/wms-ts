import { describe, expect, it } from "vitest";

import { getCapabilitiesUrl } from "../src/index.js";

const REQUEST = "SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities";

describe("getCapabilitiesUrl", () => {
  it.each([
    ["http://example.com/wms", `http://example.com/wms?${REQUEST}`],
    ["http://example.com/wms?", `http://example.com/wms?${REQUEST}`],
    ["http://example.com/wms?map=/a.map", `http://example.com/wms?map=/a.map&${REQUEST}`],
    ["http://example.com/wms?map=/a.map&", `http://example.com/wms?map=/a.map&${REQUEST}`],
    ["http://example.com/wms?SERVICE=WMS&", `http://example.com/wms?${REQUEST}`],
    [
      "http://example.com/wms?service=WMS&key=a%20b&request=GetMap&version=1.1.1#top",
      `http://example.com/wms?key=a%20b&${REQUEST}`,
    ],
    ["/proxy/wms", `/proxy/wms?${REQUEST}`],
  ])("adds its parameters to %s", (base, url) => {
    expect(getCapabilitiesUrl(base)).toBe(url);
  });

  it("takes a URL object", () => {
    expect(getCapabilitiesUrl(new URL("http://example.com/wms"))).toBe(
      `http://example.com/wms?${REQUEST}`,
    );
  });

  it("has the optional parameters, and those of the vendor", () => {
    expect(
      getCapabilitiesUrl("/wms", {
        format: "text/xml",
        updateSequence: "7",
        params: { language: "fre", token: "a&b" },
      }),
    ).toBe(`/wms?${REQUEST}&FORMAT=text%2Fxml&UPDATESEQUENCE=7&language=fre&token=a%26b`);
  });

  it("lets a parameter of the vendor replace one of the request, whatever its case", () => {
    expect(getCapabilitiesUrl("/wms", { params: { version: "1.3" } })).toBe(
      "/wms?SERVICE=WMS&REQUEST=GetCapabilities&version=1.3",
    );
  });
});
