---
"@wms-ts/wms130": minor
"@wms-ts/parser": minor
---

`GetStyles` in capabilities of WMS 1.3.0 is read and written. MapServer, ArcGIS Server and QGIS Server add it, each in a namespace of its own, and until now it was dropped with a report to `onReport`. `findOperation(capabilities, "GetStyles")` gives its URL and formats in every version of WMS.

The types have `MapServerGetStyles`, `EsriGetStyles` and `QgisGetStyles`, which can be in `_ExtendedOperation` of `Request`. Code that handles each `kind` there, or each `OperationName`, can need another case to compile.
