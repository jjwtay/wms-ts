---
"@wms-ts/parser": patch
---

Capabilities are read faster: in Node.js, a document with 3000 layers takes about a third less time. The parsers are generated with `@xmlez/xml-docs` 0.15.0, which goes through the children of an element once. What they read and write, the errors and the reports stay the same.
