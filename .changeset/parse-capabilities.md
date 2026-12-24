---
"@wms-ts/parser": minor
---

Add `parseCapabilities`, `buildCapabilities` and `parseException` for WMS 1.3.0, and `resolveLayer`, which fills in what layers inherit. Capabilities of older versions throw an `UnsupportedVersionError`; the exceptions of 1.1.0 and 1.1.1 are read, since servers of 1.3.0 send them.
