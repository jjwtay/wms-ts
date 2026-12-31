# @wms-ts/feature-info

## 0.20.0

### Minor Changes

- d3e95bc: The new entry point `@wms-ts/feature-info/lazy` has a `parseFeatureInfo` that gives a promise. It loads the code for a version of GML with the first answer in it, so that a page starts with much less. The result is the same, and `parseFeatureInfo` of `@wms-ts/feature-info` stays as it is. No code has to change.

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

### Minor Changes

- e24eac3: `parseFeatureInfo` reads the GML in the `<FeatureInfoResponse>` of WMTS. Before, it took this element for that of ArcGIS Server, and gave no features without an error.

## 0.14.0

No changes in this release.

## 0.13.1

### Patch Changes

- cb476fe: `@gml-ts/parser` 0.9 is accepted too. Before, npm refused to install its newest version beside this package. Version 0.8 still works, and no code has to change.

## 0.13.0

No changes in this release.

## 0.12.0

No changes in this release.

## 0.11.0

No changes in this release.

## 0.10.0

No changes in this release.

## 0.9.0

No changes in this release.

## 0.8.0

### Minor Changes

- e7f5dd0: Use `@xmlez/adapter` 0.17 and `@gml-ts/parser` 0.8. Update your adapter to 0.17 or later, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.8, at the same time. No code has to change: the types, and what is read and written, stay the same. Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters does not get a second copy of it. With two copies, as 0.7.0 has with an adapter of version 0.17, `error instanceof XmlParseError` is `false`.

  The new `@xmlez/adapter-sax` reads large capabilities in about half the time of `@xmlez/adapter-fast-xml-parser`, in Node.js 22 or later. It rejects some XML that is not well-formed, which the other reads.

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
