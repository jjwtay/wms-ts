---
"@wms-ts/parser": minor
"@wms-ts/request": minor
---

`timesOf` gives all times of a dimension: a `Date` for each time of a list, and the start, end and period of each interval. `timeRangeOf` still gives the first and the last.

`axisOrderOf`, `getMapUrl` and `getFeatureInfoUrl` know the axis order of a coordinate reference system by the names of OGC too, such as `urn:ogc:def:crs:EPSG::4326`. Before, they needed an `axisOrder` for it. No code has to change.
