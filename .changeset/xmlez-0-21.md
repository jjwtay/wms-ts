---
"@wms-ts/parser": patch
---

The paths of errors and reports count the elements with the same name. A `GetLegendGraphic` after a `DescribeLayer` is now `/WMS_Capabilities/Capability/Request/GetLegendGraphic[0]`, and was `GetLegendGraphic[1]`. The same goes for `Get` and `Post` in WMS 1.1.1, 1.1.0 and 1.0.0, and for the requests and the formats of 1.0.0. No code has to change, unless it compares these paths: the types, and what is read and written, stay the same.

The parsers are generated with xmlez 0.21. They still work with the adapters of version 0.18 and later.
