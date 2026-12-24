---
"@wms-ts/request": minor
---

`getFeatureInfoUrl` rounds `i` and `j` down, so that it takes the position of a pointer event. It threw a `RangeError` for one between two pixels.
