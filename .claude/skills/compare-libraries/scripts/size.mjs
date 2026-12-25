/** Bundles every library for the browser, for one job at a time. Writes `results/size.json`. */
import { writeFileSync } from "node:fs";
import process from "node:process";
import { gzipSync } from "node:zlib";

import { build } from "esbuild";

const adapter = 'import { domParserAdapter as a } from "@xmlez/adapter-domparser";';
const info = (entry) =>
  `${adapter} import { parseFeatureInfo } from "@wms-ts/feature-info${entry}"; globalThis.f = (x) => parseFeatureInfo(x, a);`;

const ENTRIES = {
  "capabilities: wms-ts": `${adapter} import { parseCapabilities, resolveLayer } from "@wms-ts/parser"; globalThis.f = (x) => resolveLayer(parseCapabilities(x, a).Capability.Layer);`,
  "capabilities: wms-ts, every version": `${adapter} import { parseAnyCapabilities, rootLayerOf } from "@wms-ts/parser"; globalThis.f = (x) => rootLayerOf(parseAnyCapabilities(x, a));`,
  "capabilities: ol": `import C from "ol/format/WMSCapabilities.js"; globalThis.f = (x) => new C().read(x);`,
  "capabilities: loaders.gl": `import { WMSCapabilitiesLoader as L } from "@loaders.gl/ogc/wms/bundled"; globalThis.f = (x) => L.parseTextSync(x);`,
  "capabilities: wms-capabilities": `import C from "wms-capabilities"; globalThis.f = (x) => new C().parse(x);`,
  "capabilities: wms-client": `import { readCapabilities } from "@alxcube/wms-client"; globalThis.f = readCapabilities;`,
  "requests: wms-ts": `import { getMapUrl, getFeatureInfoUrl } from "@wms-ts/request"; globalThis.f = [getMapUrl, getFeatureInfoUrl];`,
  "requests: ol": `import { getRequestUrl, getFeatureInfoUrl } from "ol/source/wms.js"; globalThis.f = [getRequestUrl, getFeatureInfoUrl];`,
  "requests: wms-client": `import { getMapUrl, getFeatureInfoUrl } from "@alxcube/wms-client"; globalThis.f = [getMapUrl, getFeatureInfoUrl];`,
  "feature info: wms-ts": info(""),
  "feature info: wms-ts, GML 2": info("/gml2"),
  "feature info: ol": `import F from "ol/format/WMSGetFeatureInfo.js"; globalThis.f = (x) => new F().readFeatures(x);`,
  "feature info: loaders.gl": `import { GMLLoaderWithParser as L } from "@loaders.gl/ogc/gml-loader"; globalThis.f = L;`,
  "all of it: wms-ts": `${adapter} import * as p from "@wms-ts/parser"; import * as r from "@wms-ts/request"; import * as i from "@wms-ts/feature-info"; globalThis.f = [a, p, r, i];`,
  "all of it: ogc-client, only WMS": `import { WmsEndpoint } from "@camptocamp/ogc-client"; globalThis.f = WmsEndpoint;`,
  "all of it: wms-client": `import { createClient } from "@alxcube/wms-client"; globalThis.f = createClient;`,
};

const sizes = {};
await Promise.all(
  Object.entries(ENTRIES).map(async ([name, contents]) => {
    try {
      const { outputFiles } = await build({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        write: false,
        logLevel: "silent",
        outdir: "bundle",
      });
      const script = outputFiles.find(({ path }) => path.endsWith(".js"));
      sizes[name] = gzipSync(script.contents, { level: 9 }).length;
    } catch (error) {
      sizes[name] = `error: ${error.message.slice(0, 200).replaceAll("\n", " ")}`;
    }
  }),
);
const inOrder = Object.fromEntries(Object.keys(ENTRIES).map((name) => [name, sizes[name]]));
for (const [name, size] of Object.entries(inOrder)) {
  const text = typeof size === "number" ? `${(size / 1000).toFixed(1)} KB gzip` : size;
  console.log(name.padEnd(36), text);
}
writeFileSync("results/size.json", JSON.stringify(inOrder));
