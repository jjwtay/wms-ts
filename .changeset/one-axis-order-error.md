---
"@wms-ts/epsg": minor
"@wms-ts/request": patch
---

`UnknownAxisOrderError` is in `@wms-ts/epsg` now, so that other packages can throw the same class, and one `instanceof` finds the errors of all. `@wms-ts/request` still exports it. No code has to change.
