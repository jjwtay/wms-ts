---
"@wms-ts/feature-info": minor
"@wms-ts/parser": minor
"@wms-ts/wms130": minor
---

Use `@xmlez/adapter` 0.17 and `@gml-ts/parser` 0.8. Update your adapter to 0.17 or later, and `@gml-ts/parser` and `@gml-ts/geojson` to 0.8, at the same time. No code has to change: the types, and what is read and written, stay the same. Later 0.x versions of `@xmlez/adapter` are accepted too, so an install with newer adapters does not get a second copy of it. With two copies, as 0.7.0 has with an adapter of version 0.17, `error instanceof XmlParseError` is `false`.

The new `@xmlez/adapter-sax` reads large capabilities in about half the time of `@xmlez/adapter-fast-xml-parser`, in Node.js 22 or later. It rejects some XML that is not well-formed, which the other reads.
