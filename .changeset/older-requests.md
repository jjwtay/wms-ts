---
"@wms-ts/request": minor
---

Every request takes a `version`, for servers that only have WMS 1.1.1 or 1.1.0. The other options stay the same: the box is still `[west, south, east, north]`, and the pixel `i` and `j`. Without it, requests are of 1.3.0 as before. No code has to change.
