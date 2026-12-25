# @wms-ts/wms111

TypeScript types for the capabilities of WMS 1.1.1 and 1.1.0, the versions that
older servers have. Types only: there is no runtime code.

```sh
npm install @wms-ts/wms111
```

```ts
import type { Layer } from "@wms-ts/wms111";

const world: Layer = {
  kind: "Layer",
  Title: "World",
  SRS: ["EPSG:4326"],
  Layer: [{ kind: "Layer", Name: "roads", Title: "Roads", queryable: true }],
};
```

`parseAnyCapabilities` of [`@wms-ts/parser`](../parser) reads a document into them.

## How the types are shaped

- Child elements and attributes are properties under their XML names. Those
  that can repeat, such as `SRS`, `Style` and `Layer`, are arrays.
- `WMTMSCapabilities` is the root element, `<WMT_MS_Capabilities>`.
- One `SRS` can have several codes with white space between them. That is the
  only way to have more than one in 1.1.0, and 1.1.1 allows it too.
- `HTTP` has the `Get` and `Post` elements of an operation in `items`, in their order.
- `ScaleHint` has text, since servers write `Infinity`. By the standard its
  values are the diagonal of a pixel in meters, but some servers write scale
  denominators.
- `VendorSpecificCapabilities` has whatever a server puts in it.
- A layer has what its element has. What it inherits from the layers around it
  is not filled in.

Service exceptions of these versions have the types of
[`@wms-ts/wms130`](../wms130).

## Source

Generated from `wms/1.1.1/capabilities_1_1_1.dtd` of `http://schemas.opengis.net/`,
which [`@xmlez/dtd`](https://github.com/jjwtay/xmlez) converts to an XML Schema. The DTD
of 1.1.0 has nothing that this one does not have. A DTD only has text, so the types of
numbers and booleans are those of WMS 1.3.0.
