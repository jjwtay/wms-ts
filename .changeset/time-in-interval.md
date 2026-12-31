---
"@wms-ts/parser": minor
---

`timeTextOf` writes a date in the form that the server uses for a listed time, to ask for the map of a time in an interval: `1960` for `1952/2026/P1Y`. Some servers draw another map for `1960-01-01T00:00:00Z`, without an error. No code has to change.
