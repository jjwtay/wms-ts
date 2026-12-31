# Getting started

Install the parser and an XML adapter, which reads and writes the XML itself:

```sh
npm install @wms-ts/parser @wms-ts/request @xmlez/adapter-domparser # for a web page
npm install @wms-ts/parser @wms-ts/request @xmlez/adapter-sax       # for Node.js 22 or later
```

[`@wms-ts/parser`](/packages/parser#choosing-an-xml-adapter) says how the adapters differ, and
which one to use in Node.js 20.

The packages are ES modules only: load them with `import` or `import()`.

## Read what a server offers

wms-ts does not fetch. `getCapabilitiesUrl` gives the URL, and `parseCapabilities`
takes the text of the response:

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { getCapabilitiesUrl } from "@wms-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const response = await fetch(getCapabilitiesUrl("https://example.com/wms"));
const capabilities = parseCapabilities(await response.text(), domParserAdapter);
const { Service, Capability } = capabilities;

console.log(Service.Title, Capability.Request.GetMap.Format);
```

This reads WMS 1.3.0. Some servers only have an older version, which `parseAnyCapabilities`
reads too: see [Older versions](/packages/parser#older-versions).

## List the layers

Layers are in layers, and inherit from those around them. `resolveLayer` fills that
in, so that each layer can be used on its own:

```ts
import type { Layer } from "@wms-ts/wms130";

function named(layer: Layer): readonly Layer[] {
  return [...(layer.Name === undefined ? [] : [layer]), ...(layer.Layer ?? []).flatMap(named)];
}

const layers = Capability.Layer === undefined ? [] : named(resolveLayer(Capability.Layer));
```

Only a layer with a `Name` can be asked for in a map.

## Show a map

```ts
import { findOperation } from "@wms-ts/parser";
import { getMapUrl } from "@wms-ts/request";

const map = findOperation(capabilities, "GetMap");
const url = getMapUrl(map?.url ?? "https://example.com/wms", {
  layers: ["roads"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50],
  width: 600,
  height: 400,
  format: map?.formats[0] ?? "image/png",
});
```

The box is `[west, south, east, north]` for every coordinate reference system. See
[`@wms-ts/request`](/packages/request) for the axis order, times and the other
requests.

A layer with a dimension of time can be asked for one time or a range. `timeRangeOf` of
[`@wms-ts/parser`](/packages/parser#the-times-of-a-layer) gives the first and the last one
that it has, and `listedTimesOf` each of them with the text of the server. Ask with that text,
since some servers draw another map for a time that is written in another way. For a time in an
interval, `timeTextOf` writes it as the server does. For the elevation and other dimensions there
is `valuesOf`.

## Ask what is at a pixel

`getFeatureInfoUrl` takes the options of the map with the pixel, and
[`parseFeatureInfo`](/packages/feature-info) reads the answer into features, when it is
GML or the XML of ArcGIS Server. That of `@wms-ts/feature-info/lazy` loads its code with the
first answer, which keeps the page [smaller](/packages/feature-info#a-smaller-bundle).

## Find the data of a layer

Where the server has DescribeLayer, it says at which WFS or WCS the data is:

```ts
import { findOperation, parseLayerDescriptions } from "@wms-ts/parser";
import { describeLayerUrl } from "@wms-ts/request";

const describe = findOperation(capabilities, "DescribeLayer");
if (describe !== undefined) {
  const answer = await fetch(describeLayerUrl(describe.url, { layers: ["roads"] }));
  for (const found of parseLayerDescriptions(await answer.text(), domParserAdapter)) {
    console.log(found.service, found.url, found.typeNames);
  }
}
```

## Read the styles of a layer

MapServer, ArcGIS Server and QGIS Server give the styles of layers as SLD, which
[`@sld-ts/parser`](https://jjwtay.github.io/sld-ts/) reads:

```ts
import { parseSld } from "@sld-ts/parser";
import { findOperation } from "@wms-ts/parser";
import { getStylesUrl } from "@wms-ts/request";

const styles = findOperation(capabilities, "GetStyles");
if (styles !== undefined) {
  const answer = await fetch(getStylesUrl(styles.url, { layers: ["roads"] }));
  const sld = parseSld(await answer.text(), domParserAdapter);
  console.log(sld.version, sld.items);
}
```

GeoServer has this only in WMS 1.1.1. Ask it for the capabilities of that version, read them
with `parseAnyCapabilities`, and pass `version: "1.1.1"` to `getStylesUrl`.

See [`@wms-ts/parser`](/packages/parser) for exceptions, older versions, and what
happens with content that cannot be read.
