# @wms-ts/request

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
