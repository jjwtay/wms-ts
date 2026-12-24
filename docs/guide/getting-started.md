# Getting started

The packages are not on npm yet. Once they are, install the parser and an XML
adapter, which reads and writes the XML itself:

```sh
npm install @wms-ts/parser @wms-ts/request @xmlez/adapter-domparser       # for a web page
npm install @wms-ts/parser @wms-ts/request @xmlez/adapter-fast-xml-parser # for Node.js
```

The packages are ES modules only: load them with `import` or `import()`.

## Read what a server offers

wms-ts does not fetch. `getCapabilitiesUrl` gives the URL, and `parseCapabilities`
takes the text of the response:

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { getCapabilitiesUrl } from "@wms-ts/request";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const response = await fetch(getCapabilitiesUrl("https://example.com/wms"));
const { Service, Capability } = parseCapabilities(await response.text(), domParserAdapter);

console.log(Service.Title, Capability.Request.GetMap.Format);
```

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
import { getMapUrl } from "@wms-ts/request";

const { DCPType, Format } = Capability.Request.GetMap;
const url = getMapUrl(DCPType[0]?.HTTP.Get.OnlineResource.href ?? "https://example.com/wms", {
  layers: ["roads"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50],
  width: 600,
  height: 400,
  format: Format[0] ?? "image/png",
});
```

The box is `[west, south, east, north]` for every coordinate reference system. See
[`@wms-ts/request`](/packages/request) for the axis order, times and the other
requests.

## Ask what is at a pixel

`getFeatureInfoUrl` takes the options of the map with the pixel, and
[`parseFeatureInfo`](/packages/feature-info) reads the answer into features, when it is
GML.

See [`@wms-ts/parser`](/packages/parser) for exceptions, older versions, and what
happens with content that cannot be read.
