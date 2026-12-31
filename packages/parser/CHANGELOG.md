# @wms-ts/parser

## 0.20.0

### Patch Changes

- @wms-ts/wms100@0.20.0
  - @wms-ts/wms111@0.20.0
  - @wms-ts/wms130@0.20.0

## 0.19.0

### Patch Changes

- @wms-ts/wms100@0.19.0
  - @wms-ts/wms111@0.19.0
  - @wms-ts/wms130@0.19.0

## 0.18.0

### Minor Changes

- 4a60641: `GetStyles` in capabilities of WMS 1.3.0 is read and written. MapServer, ArcGIS Server and QGIS Server add it, each in a namespace of its own, and until now it was dropped with a report to `onReport`. `findOperation(capabilities, "GetStyles")` gives its URL and formats in every version of WMS.

  The types have `MapServerGetStyles`, `EsriGetStyles` and `QgisGetStyles`, which can be in `_ExtendedOperation` of `Request`. Code that handles each `kind` there, or each `OperationName`, can need another case to compile.

### Patch Changes

- Updated dependencies [4a60641]
  - @wms-ts/wms130@0.18.0
  - @wms-ts/wms100@0.18.0
  - @wms-ts/wms111@0.18.0

## 0.17.0

### Minor Changes

- 05efb5c: `timeTextOf` writes a date in the form that the server uses for a listed time, to ask for the map of a time in an interval: `1960` for `1952/2026/P1Y`. Some servers draw another map for `1960-01-01T00:00:00Z`, without an error. No code has to change.

### Patch Changes

- @wms-ts/wms100@0.17.0
  - @wms-ts/wms111@0.17.0
  - @wms-ts/wms130@0.17.0

## 0.16.0

### Minor Changes

- c9b46b9: `listedTimesOf` gives each time of a dimension with its text as the server wrote it, beside the date. Pass the text of a time to `getMapUrl`: some servers list `1949`, and draw another map for `1949-01-01T00:00:00Z`, or answer with an error. It also reads dates without separators, such as `19181231`.

  The documentation of `timesOf` said that its dates can be the `time` of `getMapUrl`, which is not so for every server. No code has to change: `timesOf` and `timeRangeOf` stay as they are.

### Patch Changes

- @wms-ts/wms100@0.16.0
  - @wms-ts/wms111@0.16.0
  - @wms-ts/wms130@0.16.0

## 0.15.1

### Patch Changes

- 48cbb9e: The paths of errors and reports count the elements with the same name. A `GetLegendGraphic` after a `DescribeLayer` is now `/WMS_Capabilities/Capability/Request/GetLegendGraphic[0]`, and was `GetLegendGraphic[1]`. The same goes for `Get` and `Post` in WMS 1.1.1, 1.1.0 and 1.0.0, and for the requests and the formats of 1.0.0. No code has to change, unless it compares these paths: the types, and what is read and written, stay the same.

  The parsers are generated with xmlez 0.21. They still work with the adapters of version 0.18 and later.

- @wms-ts/wms100@0.15.1
  - @wms-ts/wms111@0.15.1
  - @wms-ts/wms130@0.15.1

## 0.15.0

### Patch Changes

- @wms-ts/wms100@0.15.0
  - @wms-ts/wms111@0.15.0
  - @wms-ts/wms130@0.15.0

## 0.14.0

### Minor Changes

- 0e91341: `valuesOf` gives the values of a dimension that is not one of time, such as the elevation: numbers, intervals of numbers with their resolution, and text for anything else. No code has to change.

### Patch Changes

- @wms-ts/wms100@0.14.0
  - @wms-ts/wms111@0.14.0
  - @wms-ts/wms130@0.14.0

## 0.13.1

### Patch Changes

- @wms-ts/wms100@0.13.1
  - @wms-ts/wms111@0.13.1
  - @wms-ts/wms130@0.13.1

## 0.13.0

### Minor Changes

- 7e562bc: `timesOf` gives all times of a dimension: a `Date` for each time of a list, and the start, end and period of each interval. `timeRangeOf` still gives the first and the last.

  `axisOrderOf`, `getMapUrl` and `getFeatureInfoUrl` know the axis order of a coordinate reference system by the names of OGC too, such as `urn:ogc:def:crs:EPSG::4326`. Before, they needed an `axisOrder` for it. No code has to change.

### Patch Changes

- @wms-ts/wms100@0.13.0
  - @wms-ts/wms111@0.13.0
  - @wms-ts/wms130@0.13.0

## 0.12.0

### Minor Changes

- 6662aed: WMS 1.0.0 works too, for servers that have nothing newer. `parseAnyCapabilities` and `buildAnyCapabilities` read and write it, with the types of the new package `@wms-ts/wms100`. `rootLayerOf` and `findOperation` give its layers and operations as for the other versions, and the requests take `version: "1.0.0"`.

  A `<WMTException>`, the service exception of 1.0.0, is read as well. `parseException` gives it, and the functions that read other documents throw a `ServerExceptionError` with its text. Before, both threw an `UnsupportedVersionError`.

  **If you use `parseAnyCapabilities` in TypeScript:** `version` can now be `"1.0.0"` too, with capabilities of another type. Code that takes every version except `"1.3.0"` for 1.1.1 has to check for `"1.0.0"` first. `rootLayerOf` and `findOperation` need no change, and neither does code that uses `parseCapabilities`.

### Patch Changes

- Updated dependencies [6662aed]
  - @wms-ts/wms100@0.12.0
  - @wms-ts/wms111@0.12.0
  - @wms-ts/wms130@0.12.0

## 0.11.0

### Minor Changes

- 14b8f0b: `parseAnyCapabilities` reads the capabilities of WMS 1.3.0, 1.1.1 and 1.1.0, and says which version it found. `buildAnyCapabilities` writes them again, in their own version. The types of 1.1.1 and 1.1.0 are in a new package, `@wms-ts/wms111`. `parseCapabilities` still reads 1.3.0 only, and does not bring in the parser of the older versions. No code has to change.
- a03cecc: `rootLayerOf` gives the layers of a server in the form of WMS 1.3.0 for every version, with what each layer inherits. `findOperation` takes the capabilities of WMS 1.1.1 and 1.1.0 too. No code has to change.

### Patch Changes

- Updated dependencies [14b8f0b]
  - @wms-ts/wms111@0.11.0
  - @wms-ts/wms130@0.11.0

## 0.10.0

### Minor Changes

- 712baac: Capabilities are read in about 30 to 45% less time without an `onReport`, and in about 20 to 33% less with one. The parsers are generated with xmlez 0.18, and need `@xmlez/adapter` 0.18: update your adapter to 0.18 or later at the same time. No code has to change: the types, and what is read and written, stay the same. One report is new: an attribute named `__proto__` was lost without one. The code for reading capabilities is about 0.5 KB larger, minified with gzip.

  `@xmlez/adapter-fast-xml-parser` 0.18 reads documents that start with `<?xml-stylesheet …?>`, and more of the declarations that a DOCTYPE can have. Both were errors.

### Patch Changes

- @wms-ts/wms130@0.10.0

## 0.9.0

### Minor Changes

- 00502e4: `timeRangeOf` gives the first and the last time of a dimension of time as dates.

### Patch Changes

- @wms-ts/wms130@0.9.0

## 0.8.0

### Minor Changes

- e7f5dd0: Use `@xmlez/adapter` 0.17 and `@gml-ts/parser` 0.8. Update your adapter to 0.17 or later, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.8, at the same time. No code has to change: the types, and what is read and written, stay the same. Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters does not get a second copy of it. With two copies, as 0.7.0 has with an adapter of version 0.17, `error instanceof XmlParseError` is `false`.

  The new `@xmlez/adapter-sax` reads large capabilities in about half the time of `@xmlez/adapter-fast-xml-parser`, in Node.js 22 or later. It rejects some XML that is not well-formed, which the other reads.

### Patch Changes

- Updated dependencies [e7f5dd0]
  - @wms-ts/wms130@0.8.0

## 0.7.0

### Patch Changes

- @wms-ts/wms130@0.7.0

## 0.6.0

### Minor Changes

- d38c1ac: Use `@xmlez/adapter` 0.16 and `@gml-ts/parser` 0.6. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.16, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.6, at the same time. No code has to change: the types, and what is read and written, stay the same.

### Patch Changes

- Updated dependencies [d38c1ac]
  - @wms-ts/wms130@0.6.0

## 0.5.0

### Minor Changes

- 16a2bcd: Add `parseLayerDescriptions`, which reads the answer to a DescribeLayer request: the WFS or WCS that has the data of a layer, and its feature types or coverages. It reads the documents of SLD 1.1.0 and of WMS 1.1.1.

### Patch Changes

- @wms-ts/wms130@0.5.0

## 0.4.0

### Minor Changes

- ae0acf7: Use `@xmlez/adapter` 0.15 and `@gml-ts/parser` 0.5. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.15, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.5, at the same time. No code has to change: what is read and written, the errors and the reports stay the same. A bundle with `@wms-ts/feature-info` is about a quarter smaller before compression.

### Patch Changes

- Updated dependencies [ae0acf7]
  - @wms-ts/wms130@0.4.0

## 0.3.1

### Patch Changes

- 10324e7: Capabilities are read faster: in Node.js, a document with 3000 layers takes about a third less time. The parsers are generated with `@xmlez/xml-docs` 0.15.0, which goes through the children of an element once. What they read and write, the errors and the reports stay the same.
- @wms-ts/wms130@0.3.1

## 0.3.0

### Patch Changes

- @wms-ts/wms130@0.3.0

## 0.2.0

### Minor Changes

- a236e91: Add `findOperation`, which gives the URL and the formats of a request from the capabilities.
- a236e91: `parseCapabilities` throws a `ServerExceptionError` when the server answers with a service exception, with what the server says. It is an `XmlDataError`, which was thrown before.

### Patch Changes

- @wms-ts/wms130@0.2.0

## 0.1.0

### Minor Changes

- f810627: Add `parseCapabilities`, `buildCapabilities` and `parseException` for WMS 1.3.0, and `resolveLayer`, which fills in what layers inherit. Capabilities of older versions throw an `UnsupportedVersionError`; the exceptions of 1.1.0 and 1.1.1 are read, since servers of 1.3.0 send them.

### Patch Changes

- Updated dependencies [9086ca7]
  - @wms-ts/wms130@0.1.0
