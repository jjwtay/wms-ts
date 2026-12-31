import { describe, expect, it } from "vitest";

import { parseAnyCapabilities } from "../src/index.js";
import { ADAPTERS } from "./helpers/adapters.js";
import { capabilitiesXml } from "./helpers/capabilities-xml.js";
import { oldCapabilitiesXml } from "./helpers/old-capabilities-xml.js";
import { oldestCapabilitiesXml } from "./helpers/oldest-capabilities-xml.js";

const EXTRA = `<v:Extra xmlns:v="urn:v"/>`;

const DESCRIBE_LAYER = `<sld:DescribeLayer><Format>text/xml</Format><DCPType><HTTP><Get>
  <OnlineResource xlink:type="simple" xlink:href="http://example.com/wms?"/>
</Get></HTTP></DCPType></sld:DescribeLayer>`;

describe.each(ADAPTERS)("the paths of reports with %s", (_name, adapter) => {
  function pathsOfExtra(xml: string): string[] {
    const paths: string[] = [];
    parseAnyCapabilities(xml, adapter, {
      onReport: ({ name, path }) => {
        if (name === "{urn:v}Extra") {
          paths.push(path);
        }
      },
    });
    return paths;
  }

  it("count the operations of SLD by name", () => {
    const xml = capabilitiesXml("")
      .replace("<sld:GetLegendGraphic>", `${DESCRIBE_LAYER}$&`)
      .replace("</sld:GetLegendGraphic>", `${EXTRA}$&`);
    expect(pathsOfExtra(xml)).toEqual([
      "/WMS_Capabilities/Capability/Request/GetLegendGraphic[0]/Extra",
    ]);
  });

  it("count Get and Post of WMS 1.1.1 by name", () => {
    const xml = oldCapabilitiesXml("").replaceAll("<Post>", `$&${EXTRA}`);
    expect(pathsOfExtra(xml)).toEqual([
      "/WMT_MS_Capabilities/Capability/Request/GetCapabilities/DCPType[0]/HTTP/Post[0]/Extra",
      "/WMT_MS_Capabilities/Capability/Request/GetMap/DCPType[0]/HTTP/Post[0]/Extra",
    ]);
  });

  it("count the requests, and Get and Post, of WMS 1.0.0 by name", () => {
    const xml = oldestCapabilitiesXml("").replaceAll(/<Get ([^>]*)\/>/g, `<Get $1>${EXTRA}</Get>`);
    expect(pathsOfExtra(xml)).toEqual(
      ["Map", "Capabilities", "FeatureInfo", "GetStyles"].map(
        (request) =>
          `/WMT_MS_Capabilities/Capability/Request/${request}[0]/DCPType[0]/HTTP/Get[0]/Extra`,
      ),
    );
  });
});
