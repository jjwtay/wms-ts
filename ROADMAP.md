# Roadmap

Plans that go beyond this repository. They are recorded here because the other repositories do not exist yet; each part moves to its own repository once that is created. The plan of this repository itself is [PLAN.md](PLAN.md).

All of it was agreed on December 26, 2026, and none of it is started.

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

A third repository, `map-worker` with the npm scope `@map-worker` (claimed), has a map server that runs in a web worker. Its core knows no protocol. Two kinds of plugins are loaded into it:

- **Layer plugins** draw the map. They do not know which protocol asked.
- **Server plugins** turn a request into a drawing job. Each has a class in the worker, and a typed client on the page.

One worker can answer several protocols with the same instances of the layer plugins, so their data is loaded once. The core loads the plugins, and handles drawing, the cache, cancelling and messages. The interface for server plugins stays unstable until WMS, XYZ and WMTS work with it.

## Layer plugins

Every plugin satisfies the `LayerPlugin` of the core, and nothing else: `layers()` and `render()`, and optionally `init`, `featureInfo`, `onMessage`, `onRequest` and `dispose`. A plugin knows no protocol, and imports nothing from a protocol package.

`layers()` gives a small `MapLayer` instead of the `Layer` of WMS, with facts about the layer only: a name, a title and the CRSs, and optionally bounds, styles, scale limits and whether it can be queried.

The core has the loading of plugins, the list of layers, drawing and stacking, clicks, the cache, cancelling, messages and errors. A protocol package has its capabilities, its requests and rules, and its client on the page.

## The client

Loading a plugin and offering its layers in a protocol are two steps. A plugin is loaded once, so its data is in memory once, and a message to it changes what every protocol shows. Each protocol gets a reference to it, with the details that only that protocol needs:

```ts
const worker = new MapWorker({ cache: { maxBytes: 256 * 1024 * 1024 } });
const districts = await worker.addPlugin({ url, options });

const wmsClient = await worker.addProtocol(wms());
await wmsClient.addLayers(districts);

const wmtsClient = await worker.addProtocol(wmts());
await wmtsClient.addLayers(districts, { grids: [webMercatorQuad, nasaArctic] });
```

- `MapWorker` has the plugins, messages, events, errors and the settings of the cache. The client of a protocol has only its layers and requests.
- `addProtocol` gives the typed client of the protocol, which takes its own options, such as the title in the capabilities of WMS. An application loads only the protocols that it adds.
- The application chooses which layers each protocol has. When a plugin that was added gets more layers later, those follow.
- **A missing detail never breaks the worker.** The protocol uses a default when there is a sensible one, such as the usual grid of web mercator for WMTS. Otherwise `addLayers` says why it cannot offer the layer, such as XYZ for one that is only in `EPSG:3413`, when it is given no grid for that. The other protocols are not affected.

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

## One cache

The core has one cache with one memory limit for all protocols, and drops what was used longest ago. An application can still bring its own cache, turn it off, or skip it for a single request.

- **Protocols give the box, and the core makes the key.** A protocol turns its request into layers, styles, a CRS, a box and a size. The key has everything that affects the picture, so a tile that was drawn for XYZ also answers WMTS or WMS when all of it is the same.
- **The box is rounded for the key only,** to about a hundredth of a pixel, as the worker does already. Protocols and map libraries that calculate the same box a little differently then share the image.
- **One function turns a tile into a box,** for XYZ and WMTS alike.

## Left out of the first version

- **TMS**, which counts the rows from the bottom. It can become an option of XYZ, named `scheme` as in TileJSON, when somebody needs it. Map libraries can flip the rows themselves.
- **TileJSON**, since an application adds the layers itself and has nothing to discover.

## Moving the worker

`@wms-ts/worker` moves to the new repository with its history, so `wms-ts` never has a worker on `main`.

1. The new repository starts with the worker as it is now, and all of its tests pass there.
2. Pull requests #54 and #55 are closed without merging them, with a link to the new repository. Its README links back to them.
3. Only then is the worker split into the core and the server plugin for WMS.

## Drawing ahead

Drawing the tiles just outside of the screen, while the worker is idle, is up to the server plugins for tiles: WMTS and XYZ. WMS has nothing of it, and the core does not know that it exists.

- **The server plugin chooses the tiles:** one ring around those that were last asked for, never past the edge of the grid. WMTS and XYZ share the code for it.
- **It is off by default,** since it takes battery and processor time for tiles that may never be seen: `xyz({ drawAhead: true })`.
- **Other zoom levels are not drawn ahead at first.** Measure the ring with the pan test of the demo before deciding on them.

The core only has background jobs, which any server plugin can use. It has to be the core, since a server plugin does not see the requests of the others. A background job:

- runs only when no other request waits, and is stopped when one arrives. That needs a layer plugin that yields; one that does not makes the request wait, and the documentation has to say so;
- can fill a quarter of the cache at most, and does not run without a cache.

## The demo

The demo and its polygons plugin stay where they are: on the branch `wms-worker-demo` of MapEZ, which is for testing only and is thrown away in the end.

Later, a universal library that draws polygons is planned, which a layer plugin would use, and several other libraries like it. They are not part of this roadmap yet.

## The first release

`map-worker` is released early, as `0.1.0`, with WMS and XYZ. WMTS follows in the next release.

- **In it:** the core with layer plugins, the cache, clicks, messages and cancelling; GetMap, GetCapabilities and GetFeatureInfo of WMS; XYZ on `@wmts-ts/grid`; documentation with a plugin that is a class and one that is a closure.
- **Later:** background jobs and drawing ahead, GetLegendGraphic, DescribeLayer, WMTS and OGC API.

Before it is published:

1. All tests of the worker as it is now pass, with new ones for XYZ.
2. The browser tests pass in Firefox and WebKit too, not only in Chromium.
3. The pan test of the demo is no slower than before the move.

## Order

The protocols of the worker come in this order:

1. **WMS**, which works already, so it shows that the new core loses nothing.
2. **XYZ**, which is small and needs only `@wmts-ts/grid`, so it is the first test that the core knows no protocol.
3. **WMTS**, once `wmts-ts` has its types and tile grids.
4. **OGC API – Tiles and – Maps**, with `ogcapi-ts`.
