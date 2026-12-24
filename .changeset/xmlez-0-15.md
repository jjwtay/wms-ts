---
"@wms-ts/feature-info": minor
"@wms-ts/parser": minor
"@wms-ts/wms130": minor
---

Use `@xmlez/adapter` 0.15 and `@gml-ts/parser` 0.5. Update your adapter (`@xmlez/adapter-domparser` or `@xmlez/adapter-fast-xml-parser`) to 0.15, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.5, at the same time. No code has to change: what is read and written, the errors and the reports stay the same. A bundle with `@wms-ts/feature-info` is about a quarter smaller before compression.
