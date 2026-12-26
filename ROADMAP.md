# Roadmap

Plans that go beyond this repository. They are recorded here until the other repositories exist; each part moves to its own repository once that is created. The plan of this repository itself is [PLAN.md](PLAN.md).

All of it was agreed on December 26, 2026. [`map-worker`](https://github.com/jjwtay/map-worker) exists, and has its part in [a plan of its own](https://github.com/jjwtay/map-worker/blob/main/PLAN.md). The rest is not started.

## Protocol libraries and workers are separate

A library reads and writes one protocol, and has no worker. The workers use the libraries, never the reverse.

| Protocol                   | Library                       | In the worker            |
| -------------------------- | ----------------------------- | ------------------------ |
| WMS                        | `wms-ts` (this repository)    | Server plugin            |
| WMTS                       | `wmts-ts` (new)               | Server plugin            |
| OGC API – Tiles and – Maps | `ogcapi-ts` (new, after WMTS) | A server plugin for each |
| XYZ                        | Only `@wmts-ts/grid`          | Server plugin, included  |

- **`wmts-ts`**, with the npm scope `@wmts-ts` (claimed), is a sibling of `wms-ts`, not a replacement: types, a parser and requests for WMTS.
- **XYZ** has no specification, so it needs no library of its own.
- **`ogcapi-ts`** is one repository for both standards, since both build on OGC API – Common. They are described with JSON and OpenAPI, so its types are not generated with `xmlez`. Compare it with existing libraries, such as `ogc-client`, before starting.

## A universal map worker

[`map-worker`](https://github.com/jjwtay/map-worker) has a map server that runs in a web worker. Its core knows no protocol: layers and protocols are both plugins, so one worker can answer several protocols with the same layers. It started with `@wms-ts/worker`, which was made here in [#54](https://github.com/jjwtay/wms-ts/pull/54) and [#55](https://github.com/jjwtay/wms-ts/pull/55), and has a [plan of its own](https://github.com/jjwtay/map-worker/blob/main/PLAN.md).

## Tile grids

One plain object describes any grid, so nothing assumes web mercator, tiles of 256 pixels, or scales that double:

```ts
interface TileGrid {
  id: string; // "WebMercatorQuad"
  crs: string; // "EPSG:3857"
  levels: readonly {
    id: string; // "5"; WMTS allows any name
    resolution: number; // units of the CRS per pixel
    corner: readonly [x: number, y: number]; // top left, always x first
    tileSize: readonly [width: number, height: number];
    size: readonly [columns: number, rows: number];
  }[];
}
```

- It lives in `@wmts-ts/grid`, a small package without dependencies, with the function that turns a tile into a box. `wmts-ts` uses it, and so do the packages for XYZ and WMTS of `map-worker`. It has to exist before XYZ; the rest of `wmts-ts` does not.
- The grid of web mercator and those of NASA GIBS for `EPSG:3413` and `EPSG:3031` come ready-made: tiles of 512 pixels, from the corner -4194304, 4194304. A helper builds others from a CRS, bounds, the size of a tile and the number of levels.
- WMTS writes the corner in the axis order of the CRS. Its parser turns it into x first.
- XYZ takes a grid too, and uses that of web mercator without one.

## Axis order

The table that says for each EPSG code whether x or y comes first moves from `@wms-ts/request` to a package of its own in this repository, `@wms-ts/axis-order`, with its script, license and tests. `@wms-ts/request` uses it and still exports `axisOrderOf`, so nothing changes for its users. The parser of `wmts-ts` uses it for the corners of grids.

It does not know the older form `urn:ogc:def:crs:EPSG:6.18:3:3857` yet, which WMTS 1.0.0 uses for web mercator.

## Order

The protocols of the worker come in this order:

1. **WMS**, which works already, so it shows that the new core loses nothing.
2. **XYZ**, which is small and needs only `@wmts-ts/grid`, so it is the first test that the core knows no protocol.
3. **WMTS**, once `wmts-ts` has its types and tile grids.
4. **OGC API – Tiles and – Maps**, with `ogcapi-ts`.
