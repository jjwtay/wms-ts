/**
 * Every library behind the same functions. One that a library does not have is left out, and
 * `undefined` stands for a value that it does not give. Each is used as somebody who knows it
 * would, with the options that make it read the most.
 *
 * - `capabilities(xml)`: the layers in a flat list, with what the library itself lets them inherit.
 * - `getCapabilities`, `getMap`, `getFeatureInfo`, `getLegend`, `describeLayer`: a URL. `bbox` is
 *   west, south, east, north. "by hand" says that the caller has to know the order of the axes.
 * - `featureInfo(xml)`: a list of `{ text, geometry }`.
 * - `exception(xml)`: the code and text of a service exception.
 * - `description(xml)`: the service and its URL, from an answer to DescribeLayer.
 * - `names(xml)`: only the names of the layers, where `capabilities` here adds work of its own.
 * - `rewrite(xml)`: capabilities that are read and written again.
 */
import { loadOurs } from "./tools/wms-ts.mjs";
import { loadOgcClient } from "./tools/ogc-client.mjs";
import { loadOpenLayers } from "./tools/ol.mjs";
import { loadLoaders } from "./tools/loaders-gl.mjs";
import { loadWmsClient } from "./tools/wms-client.mjs";
import { loadWmsCapabilities } from "./tools/wms-capabilities.mjs";
import { loadJsonix } from "./tools/jsonix.mjs";

/** Only the wanted library is loaded, since the speed is measured one at a time. */
export const LOADERS = {
  "wms-ts": loadOurs,
  "ogc-client": loadOgcClient,
  ol: loadOpenLayers,
  "loaders.gl": loadLoaders,
  "wms-client": loadWmsClient,
  "wms-capabilities": loadWmsCapabilities,
  jsonix: loadJsonix,
};
