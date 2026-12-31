---
"@wms-ts/parser": minor
---

`listedTimesOf` gives each time of a dimension with its text as the server wrote it, beside the date. Pass the text of a time to `getMapUrl`: some servers list `1949`, and draw another map for `1949-01-01T00:00:00Z`, or answer with an error. It also reads dates without separators, such as `19181231`.

The documentation of `timesOf` said that its dates can be the `time` of `getMapUrl`, which is not so for every server. No code has to change: `timesOf` and `timeRangeOf` stay as they are.
