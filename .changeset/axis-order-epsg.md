---
"@wms-ts/request": minor
---

`axisOrderOf` knows the axis order of 7,896 EPSG codes, up from 204: all projected and geographic 2D systems of the EPSG dataset, apart from the few where it is not clear. `getMapUrl` and `getFeatureInfoUrl` need no `axisOrder` for them any more. The order of a code that was known before is the same.
