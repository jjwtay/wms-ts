# @wms-ts/wms111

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

No changes in this release.

## 0.11.0

### Minor Changes

- 14b8f0b: `parseAnyCapabilities` reads the capabilities of WMS 1.3.0, 1.1.1 and 1.1.0, and says which version it found. `buildAnyCapabilities` writes them again, in their own version. The types of 1.1.1 and 1.1.0 are in a new package, `@wms-ts/wms111`. `parseCapabilities` still reads 1.3.0 only, and does not bring in the parser of the older versions. No code has to change.
