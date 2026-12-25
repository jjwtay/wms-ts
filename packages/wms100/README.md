# @wms-ts/wms100

TypeScript types for the capabilities of WMS 1.0.0, the first version, which a few old
servers have. Types only: there is no runtime code.

```sh
npm install @wms-ts/wms100
```

```ts
import type { Layer } from "@wms-ts/wms100";

const world: Layer = {
  kind: "Layer",
  Title: "World",
  SRS: "EPSG:4326 EPSG:3857",
  Layer: [{ kind: "Layer", Name: "roads", Title: "Roads", queryable: true }],
};
```

`parseAnyCapabilities` of [`@wms-ts/parser`](../parser) reads a document into them, and its
`rootLayerOf` and `findOperation` give the layers and the operations as for every version.

## How the types are shaped

- Child elements and attributes are properties under their XML names. Those
  that can repeat, such as `Style` and `Layer`, are arrays.
- `WMTMSCapabilities` is the root element, `<WMT_MS_Capabilities>`.
- `Request` has the operations in `items`, in their order. Their names are `Map`,
  `Capabilities` and `FeatureInfo`. The type of `<Map>` is `MapElement`, since `Map` is a
  class of JavaScript.
- `Format` has an element for each format in `items`: `{ kind: "PNG" }` for `<PNG/>`.
- `SRS` is one text, with white space between the codes. So is `Keywords`.
- `HTTP` has the `Get` and `Post` elements of an operation in `items`, in their order.
- `ScaleHint` has text, since servers write `Infinity`.
- `VendorSpecificCapabilities` has whatever a server puts in it.
- A layer has what its element has. What it inherits from the layers around it
  is not filled in.

The DTD lets a server add formats and elements of its own. These types have those that the
example of OGC, MapServer and ArcGIS Server use: the formats `SGI`, `BMP`, `PNG8`, `PNG24`,
`PNG32` and `XML`, the operation `GetStyles`, and `UserDefinedSymbolization`.
`parseAnyCapabilities` reports any other to `onReport`.

## Source

Generated from `wms/1.0.0/capabilities_1_0_0.dtd` of `http://schemas.opengis.net/`, with
those additions. [`@xmlez/dtd`](https://github.com/jjwtay/xmlez) converts it to an XML
Schema. A DTD only has text, so the types of numbers and booleans are those of WMS 1.3.0.
