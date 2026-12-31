# @wms-ts/wms100

## 0.20.0

No changes in this release.

## 0.19.0

No changes in this release.

## 0.18.0

No changes in this release.

## 0.17.0

No changes in this release.

## 0.16.0

No changes in this release.

## 0.15.1

No changes in this release.

## 0.15.0

No changes in this release.

## 0.14.0

No changes in this release.

## 0.13.1

No changes in this release.

## 0.13.0

No changes in this release.

## 0.12.0

### Minor Changes

- 6662aed: WMS 1.0.0 works too, for servers that have nothing newer. `parseAnyCapabilities` and `buildAnyCapabilities` read and write it, with the types of the new package `@wms-ts/wms100`. `rootLayerOf` and `findOperation` give its layers and operations as for the other versions, and the requests take `version: "1.0.0"`.

  A `<WMTException>`, the service exception of 1.0.0, is read as well. `parseException` gives it, and the functions that read other documents throw a `ServerExceptionError` with its text. Before, both threw an `UnsupportedVersionError`.

  **If you use `parseAnyCapabilities` in TypeScript:** `version` can now be `"1.0.0"` too, with capabilities of another type. Code that takes every version except `"1.3.0"` for 1.1.1 has to check for `"1.0.0"` first. `rootLayerOf` and `findOperation` need no change, and neither does code that uses `parseCapabilities`.
