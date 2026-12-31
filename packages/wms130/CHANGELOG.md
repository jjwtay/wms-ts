# @wms-ts/wms130

## 0.20.0

No changes in this release.

## 0.19.0

No changes in this release.

## 0.18.0

### Minor Changes

- 4a60641: `GetStyles` in capabilities of WMS 1.3.0 is read and written. MapServer, ArcGIS Server and QGIS Server add it, each in a namespace of its own, and until now it was dropped with a report to `onReport`. `findOperation(capabilities, "GetStyles")` gives its URL and formats in every version of WMS.

  The types have `MapServerGetStyles`, `EsriGetStyles` and `QgisGetStyles`, which can be in `_ExtendedOperation` of `Request`. Code that handles each `kind` there, or each `OperationName`, can need another case to compile.

## 0.17.0

No changes in this release.

## 0.16.0

No changes in this release.

## 0.15.1

No changes in this release.

## 0.15.0

No changes in this release.

## 0.14.0

No changes in this release.

## 0.13.1

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

No changes in this release.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.0

### Minor Changes

- e7f5dd0: Use `@xmlez/adapter` 0.17 and `@gml-ts/parser` 0.8. Update your adapter to 0.17 or later, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.8, at the same time. No code has to change: the types, and what is read and written, stay the same. Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters does not get a second copy of it. With two copies, as 0.7.0 has with an adapter of version 0.17, `error instanceof XmlParseError` is `false`.

  The new `@xmlez/adapter-sax` reads large capabilities in about half the time of `@xmlez/adapter-fast-xml-parser`, in Node.js 22 or later. It rejects some XML that is not well-formed, which the other reads.

## 0.7.0

No changes in this release.

## 0.6.0

### Minor Changes

- d38c1ac: Use `@xmlez/adapter` 0.16 and `@gml-ts/parser` 0.6. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.16, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.6, at the same time. No code has to change: the types, and what is read and written, stay the same.

## 0.5.0

No changes in this release.

## 0.4.0

### Minor Changes

- ae0acf7: Use `@xmlez/adapter` 0.15 and `@gml-ts/parser` 0.5. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.15, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.5, at the same time. No code has to change: what is read and written, the errors and the reports stay the same. A bundle with `@wms-ts/feature-info` is about a quarter smaller before compression.

## 0.3.1

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- 9086ca7: Add the types of WMS 1.3.0 capabilities and service exceptions, generated from the OGC schemas.
