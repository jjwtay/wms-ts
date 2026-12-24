# @wms-ts/parser

Parses and builds the capabilities of WMS 1.3.0, parses service exceptions, and
resolves what a layer inherits. The results are typed by
[`@wms-ts/wms130`](../wms130).

```sh
npm install @wms-ts/parser @xmlez/adapter-domparser
```

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const { Service, Capability } = parseCapabilities(xml, domParserAdapter);
const root = Capability.Layer && resolveLayer(Capability.Layer);
```

`buildCapabilities(capabilities, adapter)` writes a document again.

## Choosing an XML adapter

- **In a web page**, use `domParserAdapter` of `@xmlez/adapter-domparser`. It uses
  the XML parser of the browser.
- **In Node.js**, use `fastXmlParserAdapter` of `@xmlez/adapter-fast-xml-parser`. It does
  not load in a browser without [an override](https://github.com/jjwtay/xmlez/issues/29).

They give the same documents.

## What layers inherit

A parsed layer has what its element has. `resolveLayer` takes the root layer and
gives the same tree with what each layer inherits, by the rules of the standard:

- `CRS`, `Style` and `AuthorityURL` are added to the inherited ones.
- A `BoundingBox` replaces the inherited one of the same CRS, and a `Dimension` the
  one of the same name.
- `EX_GeographicBoundingBox`, `Attribution`, the scale denominators and attributes
  such as `queryable` are inherited unless the layer has its own.
- The rest, such as `Name` and `Abstract`, is not inherited.

## What cannot be read

Content that does not fit the types is left out, and the rest is read. So are the
elements that INSPIRE, MapServer and others add. Pass `onReport` to be told:

```ts
parseCapabilities(xml, domParserAdapter, {
  onReport: ({ path, message }) => console.warn(path, message),
});
```

A layer without a `Title`, which WMS requires, is left out with the layers in it.
With `errors: "throw"` the first such error throws. Elements that WMS does not have
are still only reported.

## Exceptions

A server can answer any request with a service exception, often with the HTTP
status 200. `parseCapabilities` then throws an `XmlDataError`, and `parseException`
reads it:

```ts
import { parseException } from "@wms-ts/parser";

const [first] = parseException(xml, domParserAdapter).ServiceException ?? [];
console.error(first?.code, first?.value);
```

It also reads the exceptions of WMS 1.1.0 and 1.1.1, which have the same elements:
servers such as ArcGIS answer requests of version 1.3.0 with them.

## Only WMS 1.3.0

Capabilities of version 1.0.0, 1.1.0 or 1.1.1 throw an `UnsupportedVersionError`,
whose `version` is the one of the document. Many servers have several versions, so
ask for this one with `VERSION=1.3.0`.
