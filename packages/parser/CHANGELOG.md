# @wms-ts/parser

## 0.1.0

### Minor Changes

- f810627: Add `parseCapabilities`, `buildCapabilities` and `parseException` for WMS 1.3.0, and `resolveLayer`, which fills in what layers inherit. Capabilities of older versions throw an `UnsupportedVersionError`; the exceptions of 1.1.0 and 1.1.1 are read, since servers of 1.3.0 send them.

### Patch Changes

- Updated dependencies [9086ca7]
  - @wms-ts/wms130@0.1.0
