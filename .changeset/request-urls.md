---
"@wms-ts/request": minor
---

Add `getCapabilitiesUrl`, `getMapUrl`, `getFeatureInfoUrl`, `getLegendGraphicUrl` and `describeLayerUrl` for WMS 1.3.0, and `axisOrderOf`. Boxes are written in the axis order of their coordinate reference system, and one that is not known throws an `UnknownAxisOrderError`.
