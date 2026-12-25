# @wms-ts/feature-info

## 0.7.0

No changes in this release.

## 0.6.0

### Minor Changes

- d38c1ac: Use `@xmlez/adapter` 0.16 and `@gml-ts/parser` 0.6. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.16, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.6, at the same time. No code has to change: the types, and what is read and written, stay the same.

## 0.5.0

No changes in this release.

## 0.4.0

### Minor Changes

- ae0acf7: Use `@xmlez/adapter` 0.15 and `@gml-ts/parser` 0.5. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.15, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.5, at the same time. No code has to change: what is read and written, the errors and the reports stay the same. A bundle with `@wms-ts/feature-info` is about a quarter smaller before compression.

## 0.3.1

No changes in this release.

## 0.3.0

### Minor Changes

- f4c712f: Read the feature info of ArcGIS Server, which threw an `UnsupportedFeatureInfoError`. `featureInfoFormat` gives `application/vnd.esri.wms_featureinfo_xml` for a server without GML that has it.

## 0.2.0

### Minor Changes

- a236e91: Add `featureInfoFormat`, which picks the format to ask for, and the entry points `/gml2`, `/gml31` and `/gml32`, which leave the code for the other versions of GML out of a bundle.

## 0.1.0

### Minor Changes

- 98df883: Add `parseFeatureInfo`, which reads GML feature collections and the `msGMLOutput` of MapServer into a document of `@gml-ts/parser`. Other XML throws an `UnsupportedFeatureInfoError`.
