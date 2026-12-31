---
"@wms-ts/request": minor
---

`getStylesUrl` builds the URL that asks for the styles of layers, as a document of SLD. `findOperation(capabilities, "GetStyles")` of `@wms-ts/parser` gives where to send it, and `parseSld` of `@sld-ts/parser` reads the answer. No code has to change.
