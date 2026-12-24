# @wms-ts/feature-info

## 0.2.0

### Minor Changes

- a236e91: Add `featureInfoFormat`, which picks the format to ask for, and the entry points `/gml2`, `/gml31` and `/gml32`, which leave the code for the other versions of GML out of a bundle.

## 0.1.0

### Minor Changes

- 98df883: Add `parseFeatureInfo`, which reads GML feature collections and the `msGMLOutput` of MapServer into a document of `@gml-ts/parser`. Other XML throws an `UnsupportedFeatureInfoError`.
