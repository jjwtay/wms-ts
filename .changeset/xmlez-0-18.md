---
"@wms-ts/parser": minor
---

Capabilities are read in about 30 to 45% less time without an `onReport`, and in about 20 to 33% less with one. The parsers are generated with xmlez 0.18, and need `@xmlez/adapter` 0.18: update your adapter to 0.18 or later at the same time. No code has to change: the types, and what is read and written, stay the same. The code for reading capabilities is about 0.5 KB larger, minified with gzip.

`@xmlez/adapter-fast-xml-parser` 0.18 reads documents that start with `<?xml-stylesheet …?>`, and more of the declarations that a DOCTYPE can have. Both were errors.
