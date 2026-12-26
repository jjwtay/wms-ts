---
"@wms-ts/epsg": minor
"@wms-ts/request": minor
---

The new package `@wms-ts/epsg` has the axis order, the unit in meters and the short name of each EPSG system for maps: `axisOrderOf`, `metersPerUnitOf` and `crsNameOf`. `@wms-ts/request` uses it, and still exports `axisOrderOf`. It now also knows the forms `urn:ogc:def:crs:EPSG:6.18:3:3857` and `urn:ogc:def:crs:OGC:2:84`.
