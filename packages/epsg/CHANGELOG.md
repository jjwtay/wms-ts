# @wms-ts/epsg

## 0.20.0

No changes in this release.

## 0.19.0

No changes in this release.

## 0.18.0

No changes in this release.

## 0.17.0

No changes in this release.

## 0.16.0

### Minor Changes

- 8930984: `UnknownAxisOrderError` is in `@wms-ts/epsg` now, so that other packages can throw the same class, and one `instanceof` finds the errors of all. `@wms-ts/request` still exports it. No code has to change.

## 0.15.1

No changes in this release.

## 0.15.0

### Minor Changes

- e24eac3: The new package `@wms-ts/epsg` has the axis order, the unit in meters and the short name of each EPSG system for maps: `axisOrderOf`, `metersPerUnitOf` and `crsNameOf`. `@wms-ts/request` uses it, and still exports `axisOrderOf`. It now also knows the forms `urn:ogc:def:crs:EPSG:6.18:3:3857` and `urn:ogc:def:crs:OGC:2:84`.
