# @wms-ts/parser

## 0.3.0

### Patch Changes

- @wms-ts/wms130@0.3.0

## 0.2.0

### Minor Changes

- a236e91: Add `findOperation`, which gives the URL and the formats of a request from the capabilities.
- a236e91: `parseCapabilities` throws a `ServerExceptionError` when the server answers with a service exception, with what the server says. It is an `XmlDataError`, which was thrown before.

### Patch Changes

- @wms-ts/wms130@0.2.0

## 0.1.0

### Minor Changes

- f810627: Add `parseCapabilities`, `buildCapabilities` and `parseException` for WMS 1.3.0, and `resolveLayer`, which fills in what layers inherit. Capabilities of older versions throw an `UnsupportedVersionError`; the exceptions of 1.1.0 and 1.1.1 are read, since servers of 1.3.0 send them.

### Patch Changes

- Updated dependencies [9086ca7]
  - @wms-ts/wms130@0.1.0
