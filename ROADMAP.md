# Roadmap

Plans that go beyond this repository, whose own plan is [PLAN.md](PLAN.md). What was agreed here on December 26, 2026, is built, except for [`ogcapi-ts`](#still-to-come-ogcapi-ts). Each library has a repository with a plan of its own, which has what was found and decided since.

## What there is

| Repository                                                 | What it is for                                             | Plan                                                              | In `map-worker`  |
| ---------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- | ---------------- |
| `wms-ts`, this one                                         | Maps from a server: WMS                                    | [PLAN.md](PLAN.md)                                                | Server plugin    |
| [`wmts-ts`](https://github.com/jjwtay/wmts-ts)             | Tiles from a server: WMTS, and tile grids for any protocol | [Plan](https://github.com/jjwtay/wmts-ts/blob/main/PLAN.md)       | Server plugin    |
| [`wfs-ts`](https://github.com/jjwtay/wfs-ts)               | Features from a server: WFS 2.0, with filters and edits    | [Plan](https://github.com/jjwtay/wfs-ts/blob/main/PLAN.md)        | Server plugin    |
| [`sld-ts`](https://github.com/jjwtay/sld-ts)               | Map styles: SLD 1.0.0 and 1.1.0, and legends               | [Plan](https://github.com/jjwtay/sld-ts/blob/main/PLAN.md)        | Styles of layers |
| [`cap-alerts-ts`](https://github.com/jjwtay/cap-alerts-ts) | Public alerts, such as weather warnings: CAP 1.2           | [Plan](https://github.com/jjwtay/cap-alerts-ts/blob/main/PLAN.md) | Layer plugin     |
| [`avwx-ts`](https://github.com/jjwtay/avwx-ts)             | Aviation weather: the XML of AWC, and IWXXM                | [Plan](https://github.com/jjwtay/avwx-ts/blob/main/PLAN.md)       | Layer plugin     |
| [`map-worker`](https://github.com/jjwtay/map-worker)       | A map server in a web worker, for all of these and XYZ     | [Plan](https://github.com/jjwtay/map-worker/blob/main/PLAN.md)    |                  |

## How they fit together

- **Protocol libraries and workers are separate.** A library reads and writes one protocol or format, and has no worker. `map-worker` uses the libraries, never the reverse. Its core knows no protocol: layers and protocols are both plugins.
- **No fetching, and no map libraries.** Requests are URLs, or text to send. What a style or a symbol looks like comes out as plain data, or as SVG. Turning it into the styles of a map library is not a part of any of them, and neither are controls such as a time slider: an application has them, or they get a plan of their own.
- **What several need is in one place.** `@wms-ts/epsg` has the axis order and the unit of each system, `@wmts-ts/grid` the tile grids, and [`gml-ts`](https://github.com/jjwtay/gml-ts) reads GML.
- **XYZ** has no specification, so it has no library of its own: `map-worker` needs only `@wmts-ts/grid` for it.

## Still to come: `ogcapi-ts`

For OGC API – Tiles and OGC API – Maps. It is not started.

- **One repository for both,** since both build on OGC API – Common. They are described with JSON and OpenAPI, so its types are not generated with `xmlez`.
- **Compare it with existing libraries,** such as `ogc-client`, before starting.
- **It uses what is there:** `@wmts-ts/grid` for the tile grids, and `@wms-ts/epsg` for their corners and scales.
- **`map-worker` gets server plugins for it,** as the next protocols after those it has: [map-worker #22](https://github.com/jjwtay/map-worker/issues/22).
- **OGC API – Features is not a part of it.** It can come later.
