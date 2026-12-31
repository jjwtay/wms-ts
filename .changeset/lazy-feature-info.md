---
"@wms-ts/feature-info": minor
---

The new entry point `@wms-ts/feature-info/lazy` has a `parseFeatureInfo` that gives a promise. It loads the code for a version of GML with the first answer in it, so that a page starts with much less. The result is the same, and `parseFeatureInfo` of `@wms-ts/feature-info` stays as it is. No code has to change.
