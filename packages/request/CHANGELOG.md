# @wms-ts/request

## 0.20.0

### Patch Changes

- @wms-ts/epsg@0.20.0

## 0.19.0

### Minor Changes

- 248396e: `getStylesUrl` builds the URL that asks for the styles of layers, as a document of SLD. `findOperation(capabilities, "GetStyles")` of `@wms-ts/parser` gives where to send it, and `parseSld` of `@sld-ts/parser` reads the answer. No code has to change.

### Patch Changes

- @wms-ts/epsg@0.19.0

## 0.18.0

### Patch Changes

- @wms-ts/epsg@0.18.0

## 0.17.0

### Patch Changes

- @wms-ts/epsg@0.17.0

## 0.16.0

### Patch Changes

- 8930984: `UnknownAxisOrderError` is in `@wms-ts/epsg` now, so that other packages can throw the same class, and one `instanceof` finds the errors of all. `@wms-ts/request` still exports it. No code has to change.
- Updated dependencies [8930984]
  - @wms-ts/epsg@0.16.0

## 0.15.1

### Patch Changes

- @wms-ts/epsg@0.15.1

## 0.15.0

### Minor Changes

- e24eac3: The new package `@wms-ts/epsg` has the axis order, the unit in meters and the short name of each EPSG system for maps: `axisOrderOf`, `metersPerUnitOf` and `crsNameOf`. `@wms-ts/request` uses it, and still exports `axisOrderOf`. It now also knows the forms `urn:ogc:def:crs:EPSG:6.18:3:3857` and `urn:ogc:def:crs:OGC:2:84`.

### Patch Changes

- Updated dependencies [e24eac3]
  - @wms-ts/epsg@0.15.0

## 0.14.0

No changes in this release.

## 0.13.1

No changes in this release.

## 0.13.0

### Minor Changes

- 7e562bc: `timesOf` gives all times of a dimension: a `Date` for each time of a list, and the start, end and period of each interval. `timeRangeOf` still gives the first and the last.

  `axisOrderOf`, `getMapUrl` and `getFeatureInfoUrl` know the axis order of a coordinate reference system by the names of OGC too, such as `urn:ogc:def:crs:EPSG::4326`. Before, they needed an `axisOrder` for it. No code has to change.

## 0.12.0

### Minor Changes

- 6662aed: WMS 1.0.0 works too, for servers that have nothing newer. `parseAnyCapabilities` and `buildAnyCapabilities` read and write it, with the types of the new package `@wms-ts/wms100`. `rootLayerOf` and `findOperation` give its layers and operations as for the other versions, and the requests take `version: "1.0.0"`.

  A `<WMTException>`, the service exception of 1.0.0, is read as well. `parseException` gives it, and the functions that read other documents throw a `ServerExceptionError` with its text. Before, both threw an `UnsupportedVersionError`.

  **If you use `parseAnyCapabilities` in TypeScript:** `version` can now be `"1.0.0"` too, with capabilities of another type. Code that takes every version except `"1.3.0"` for 1.1.1 has to check for `"1.0.0"` first. `rootLayerOf` and `findOperation` need no change, and neither does code that uses `parseCapabilities`.

## 0.11.0

### Minor Changes

- ed03ecf: Every request takes a `version`, for servers that only have WMS 1.1.1 or 1.1.0. The other options stay the same: the box is still `[west, south, east, north]`, and the pixel `i` and `j`. Without it, requests are of 1.3.0 as before. No code has to change.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.0

No changes in this release.

## 0.7.0

### Minor Changes

- df264fc: `axisOrderOf` knows the axis order of 7,896 EPSG codes, up from 204: all projected and geographic 2D systems of the EPSG dataset, apart from the few where it is not clear. `getMapUrl` and `getFeatureInfoUrl` need no `axisOrder` for them any more. The order of a code that was known before is the same.

## 0.6.0

No changes in this release.

## 0.5.0

No changes in this release.

## 0.4.0

No changes in this release.

## 0.3.1

No changes in this release.

## 0.3.0

No changes in this release.

## 0.2.0

### Minor Changes

- a236e91: `getFeatureInfoUrl` rounds `i` and `j` down, so that it takes the position of a pointer event. It threw a `RangeError` for one between two pixels.

## 0.1.0

### Minor Changes

- 3cfad1a: Add `getCapabilitiesUrl`, `getMapUrl`, `getFeatureInfoUrl`, `getLegendGraphicUrl` and `describeLayerUrl` for WMS 1.3.0, and `axisOrderOf`. Boxes are written in the axis order of their coordinate reference system, and one that is not known throws an `UnknownAxisOrderError`.
