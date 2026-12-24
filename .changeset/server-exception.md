---
"@wms-ts/parser": minor
---

`parseCapabilities` throws a `ServerExceptionError` when the server answers with a service exception, with what the server says. It is an `XmlDataError`, which was thrown before.
