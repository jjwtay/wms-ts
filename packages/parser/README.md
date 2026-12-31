# @wms-ts/parser

Parses and builds the capabilities of WMS 1.3.0, 1.1.1, 1.1.0 and 1.0.0, parses service exceptions and
the answers to DescribeLayer, and resolves what a layer inherits. The results are typed by
[`@wms-ts/wms130`](../wms130), and those of the older versions by
[`@wms-ts/wms111`](../wms111) and [`@wms-ts/wms100`](../wms100).

```sh
npm install @wms-ts/parser @xmlez/adapter-domparser
```

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const capabilities = parseCapabilities(xml, domParserAdapter);
const { Service, Capability } = capabilities;
const root = Capability.Layer && resolveLayer(Capability.Layer);
```

`buildCapabilities(capabilities, adapter)` writes a document again.

## Choosing an XML adapter

- **In a web page**, use `domParserAdapter` of `@xmlez/adapter-domparser`. It uses
  the XML parser of the browser.
- **In Node.js 22 or later**, use `saxAdapter` of `@xmlez/adapter-sax`. It is the fastest:
  large capabilities are read in about half the time. It also works in a web worker, which
  has no `DOMParser`.
- **In Node.js 20**, use `fastXmlParserAdapter` of `@xmlez/adapter-fast-xml-parser`. It does
  not load in a browser without [an override](https://github.com/jjwtay/xmlez/issues/29).

They give the same capabilities for the documents of the servers that we test with. For XML
that is not well-formed they differ: `saxAdapter` throws for a `&nbsp;` that is not declared,
a `<` in an attribute or a `]]>` in text, which `fastXmlParserAdapter` reads. The
[README of `@xmlez/adapter-sax`](https://github.com/jjwtay/xmlez/tree/main/packages/adapter-sax#readme)
lists the differences.

The adapters throw the `XmlParseError` of `@xmlez/adapter` for text that is not XML. Use an
adapter of version 0.18 or later. If you stay on an older version than the newest, install
`@xmlez/adapter` in the same version too. Otherwise there can be two copies of it, and
`error instanceof XmlParseError` is `false`.

## Where to send a request

`findOperation` gives the URL and the formats of a request, or `undefined` when the
server does not have it:

```ts
const map = findOperation(capabilities, "GetMap");
map?.url; // for getMapUrl of @wms-ts/request
map?.formats; // ["image/png", "image/jpeg"]
```

`GetStyles`, which gives the styles of layers as SLD, is not in WMS 1.3.0. MapServer,
ArcGIS Server and QGIS Server add it, each in a namespace of its own, and `findOperation`
finds that of each. `buildCapabilities` writes it in the same namespace. GeoServer lists it
only in its capabilities of 1.1.1. `getStylesUrl` of [`@wms-ts/request`](../request) builds
the request.

## What layers inherit

A parsed layer has what its element has. `resolveLayer` takes the root layer and
gives the same tree with what each layer inherits, by the rules of the standard:

- `CRS`, `Style` and `AuthorityURL` are added to the inherited ones.
- A `BoundingBox` replaces the inherited one of the same CRS, and a `Dimension` the
  one of the same name.
- `EX_GeographicBoundingBox`, `Attribution`, the scale denominators and attributes
  such as `queryable` are inherited unless the layer has its own.
- The rest, such as `Name` and `Abstract`, is not inherited.

## The times of a layer

`timeRangeOf` gives the first and the last time of a `Dimension` of time as dates, for a
slider or a calendar:

```ts
import { timeRangeOf } from "@wms-ts/parser";

const time = layer.Dimension?.find(({ name }) => name === "time");
time?.default; // "2024-06-01"
const range = time && timeRangeOf(time);
range?.start; // 2024-01-01T00:00:00.000Z, for "2024-01-01/2024-12-31/P1D"
range?.end; // 2024-12-31T00:00:00.000Z
```

- `timesOf(time)` gives each of the times in its place: a `Date` for one, and
  `{ start, end, period }` for an interval such as `2024-01-01/2024-12-31/P1D`. The times
  in an interval are not listed.
- Use the layer of `resolveLayer`, since a layer can inherit its dimensions.
- A time without a zone is UTC. `2024` and `2024-06` stand for their first moment.
- Both are `undefined` for a dimension with something that is not a date, such as `current`.
- Not every time between the first and the last has data.

### The time of a map

Some servers want a time just as they list it. When they list `1949`, they draw another map
for `1949-01-01T00:00:00Z`, or answer with an error. `listedTimesOf` gives each time with its
text: show the date, and ask with the text.

```ts
import { listedTimesOf } from "@wms-ts/parser";

for (const { text, time: date } of (time && listedTimesOf(time)) ?? []) {
  if (date instanceof Date) {
    addToList(date, () => getMapUrl(url, { ...map, time: text }));
  }
}
```

An interval is `{ text, time: { start, end, period } }`. Do not ask for a map with its text: a
server can answer with the map of its default time. `timeTextOf` writes a date in the form of
that text, for a slider over the interval:

```ts
import { timeTextOf } from "@wms-ts/parser";

// For an `interval` with the text "1952/2026/P1Y":
timeTextOf(new Date("1960-06-15"), interval); // "1960"
```

- `timeTextOf` leaves out what the form has no place for, and takes the form of the start when
  the end has another one. It does not check that the server has the time: with a period, that
  is the start and each time that is a number of periods after it.
- `listedTimesOf` also reads dates without separators, such as `19181231`. `timesOf` and
  `timeRangeOf` give `undefined` for them, since a `Date` alone does not say that the server
  writes them so.

## The values of other dimensions

`valuesOf` gives the values of a dimension that is not one of time, such as the elevation:

```ts
import { valuesOf } from "@wms-ts/parser";

const elevation = layer.Dimension?.find(({ name }) => name === "elevation");
const values = elevation && valuesOf(elevation);
// [0, 100, 250.5] for "0,100,250.5"
// [{ start: 0, end: 1000, resolution: 100 }] for "0/1000/100"
// ["surface", "850hPa"] for "surface,850hPa"
```

- Each can be the `elevation` of `getMapUrl`, or one of its `dimensions`.
- The values in an interval are not listed.
- Codes such as `00,06,12` stay text, since a server that has `06` may not know `6`.

## Where the data of a layer is

A server with SLD can say at which WFS or WCS the data of its layers is. Ask with
`describeLayerUrl` of [`@wms-ts/request`](../request), and read the answer with
`parseLayerDescriptions`:

```ts
import { parseLayerDescriptions } from "@wms-ts/parser";

const [first] = parseLayerDescriptions(xml, domParserAdapter);
first?.service; // "wfs" for features, "wcs" for coverages
first?.url; // "https://example.com/wfs?"
first?.typeNames; // ["topp:states"]
```

- `url` and `service` are left out when the server does not give them. MapServer has no
  `url` for a layer that is not in its WFS or WCS.
- `name`, that of the layer, is only in the document of WMS 1.1.1, which GeoServer gives
  for every version. Without it, ask for one layer at a time to know which is which.
- The prefix of a type name stays as it is written: ask the WFS for its namespace.

A service exception throws a `ServerExceptionError`, as below.

## What cannot be read

Content that does not fit the types is left out, and the rest is read. So are the
elements that INSPIRE and others add. Pass `onReport` to be told:

```ts
parseCapabilities(xml, domParserAdapter, {
  onReport: ({ message, name, path }) => console.warn(message, name, path),
  // unknown element {http://inspire.ec.europa.eu/schemas/inspire_vs/1.0}ExtendedCapabilities /WMS_Capabilities/...
});
```

A layer without a `Title`, which WMS requires, is left out with the layers in it.
With `errors: "throw"` the first such error throws. Elements that WMS does not have
are still only reported.

## Exceptions

A server that cannot answer sends a `<ServiceExceptionReport>`, often with the HTTP
status 200. In place of capabilities, it makes `parseCapabilities` throw a
`ServerExceptionError`: its `reason` has what the server says, and its `report` the whole
answer. For the answer to another request, use `parseException`:

```ts
import { parseException } from "@wms-ts/parser";

const [first] = parseException(xml, domParserAdapter).ServiceException ?? [];
console.error(first?.code, first?.value);
```

It also reads the exceptions of WMS 1.1.0 and 1.1.1, which have the same elements:
servers such as ArcGIS answer requests of version 1.3.0 with them. The `<WMTException>` of
1.0.0 only has a text, which is the `value` of the one exception.

## Older versions

Ask a server for 1.3.0, with `VERSION=1.3.0`. One that does not have it answers with the
version that it has. `parseAnyCapabilities` reads 1.3.0, 1.1.1, 1.1.0 and 1.0.0, and says
which it is:

```ts
import { parseAnyCapabilities } from "@wms-ts/parser";

const result = parseAnyCapabilities(xml, domParserAdapter);
if (result.version === "1.3.0") {
  result.capabilities.Capability.Layer?.CRS; // the types of @wms-ts/wms130
} else if (result.version === "1.0.0") {
  result.capabilities.Capability.Layer?.SRS; // the types of @wms-ts/wms100: one text
} else {
  result.capabilities.Capability.Layer?.SRS; // the types of @wms-ts/wms111: a list
}
```

`buildAnyCapabilities(result, adapter)` writes a document again, in its own version.

`parseCapabilities` reads 1.3.0 only, and does not bring in the parser of the older versions.

The layers have other names and forms in the older versions. `rootLayerOf` gives them in
the form of 1.3.0 for every version, with what each layer inherits:

```ts
import { findOperation, rootLayerOf } from "@wms-ts/parser";

const root = rootLayerOf(result);
root?.CRS; // from SRS, one code in each item
root?.EX_GeographicBoundingBox; // from LatLonBoundingBox
root?.Dimension; // with the values of Extent, for timeRangeOf

findOperation(result.capabilities, "GetMap")?.url; // takes every version too
```

For the map, pass the `version` of the result to `getMapUrl` of [`@wms-ts/request`](../request):

```ts
getMapUrl(url, { ...map, version: result.version });
```

- **`ScaleHint`** has the numbers that a server of an older version writes, and is not made into
  scale denominators. By the standard they are the diagonal of a pixel in meters, but some
  servers write scale denominators, and the document does not say which.
- **`BoundingBox`** is as written: with x before y in the older versions, and in the axis
  order of the CRS in 1.3.0. Use `EX_GeographicBoundingBox` to place a layer on a map.

- **The formats of 1.0.0** are elements such as `<PNG/>`. `findOperation` gives those of images
  as media types, such as `image/png`, which servers of today take, and the others by the name
  of the element, such as `GML.1`.
- **`DataURL` and `StyleURL` of 1.0.0** do not say their format, so `Format` is empty.

A document of a version that is not read throws an `UnsupportedVersionError`, whose
`version` is the one of the document.
