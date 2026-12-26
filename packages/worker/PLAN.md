# `@wms-ts/worker` plan

Dec 25, 2026 · @JJ

The design of milestone 9 of the [root plan](../../PLAN.md). Nothing is implemented yet. The code below shows the intended shape, and its names can still change.

## The problem

A map with thousands of polygons, images and icons, from KML and similar formats, is too much to draw on the main thread. Drawing it in a web worker helps, but the first design still drew the whole viewport again on every pan, one polygon after another, even when the data had not changed.

## The idea

Emulate a WMS server inside a web worker. Messages take the place of HTTP. A typed client on the main thread has the requests of WMS as methods, and plugins loaded into the worker provide the layers. The worker caches the images that it answers with, so a repeated request costs nothing to draw.

| Part       | Runs in     | Job                                                                                                   |
| ---------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| **Client** | Main thread | The requests of WMS as typed methods, adding and removing layers, and events when images are outdated |
| **Server** | Worker      | Loads plugins, builds the capabilities, answers requests, stacks and caches images                    |
| **Plugin** | Worker      | Owns its data, draws its layers, answers queries, says what changed, and has messages of its own      |

One package with three entry points:

| Import                  | For                                         |
| ----------------------- | ------------------------------------------- |
| `@wms-ts/worker`        | The client, on the main thread              |
| `@wms-ts/worker/server` | The server, in the worker                   |
| `@wms-ts/worker/plugin` | The plugin interface, and a helper to yield |

The client and the server are built and released together, as a pair. The client instantiates the worker itself, or takes one that the caller made:

```ts
const client = new WmsWorkerClient();
// For a setup in which the default does not find the file of the worker:
const client = new WmsWorkerClient({ worker });
```

The option is there because each bundler has its own way to find a worker file that a library refers to. Both ways run the same server.

## Scope

- **WMS only, without tiles.** A request can have any box, size and CRS: one image for the whole screen, or many small ones. A caller who wants tiles converts x/y/z to boxes, as Leaflet does for WMS. The same tile then gives the same request, which the cache answers. WMTS gets a repository of its own, `wmts-ts`.
- **No map adapters.** Those for Leaflet, Cesium and the ArcGIS API for JavaScript 3 go in another repository. What they need from this package is [below](#what-the-map-libraries-need).
- **No layers of its own**, apart from a small example. KML, drawn shapes and ship symbols are plugins in libraries of their own.
- **No opinion on the data of a plugin.** How much there is, how often it changes, and how its shapes are found, simplified and drawn are up to the plugin, as is what it caches for itself. There is no spatial index here.
- **No WMS requests over the network.** The server only loads the modules of plugins. A plugin can fetch its own data.

## Plugins

```ts
interface LayerPlugin<Message = never, Info = never> {
  /** The layers for the capabilities, as types of `@wms-ts/wms130`. */
  layers(): readonly Layer[];
  render(request: RenderRequest, signal: AbortSignal): Promise<ImageBitmap | OffscreenCanvas>;
  featureInfo?(request: InfoRequest, signal: AbortSignal): Promise<readonly Info[]>;
  legendGraphic?(request: LegendRequest): Promise<ImageBitmap | OffscreenCanvas>;
  describeLayer?(layer: string): LayerDescription;
  onMessage?(message: Message): void;
  dispose?(): void;
}

interface PluginHost {
  /** Without `bbox`, the whole layer is outdated. */
  invalidate(change: { layer: string; crs?: string; bbox?: BoundingBox }): void;
  /** The layers are not the same any more: rebuild the capabilities. */
  layersChanged(): void;
  /** Send a message of the plugin to the client. */
  postMessage(message: unknown): void;
}
```

- **Loading:** `client.addLayer({ url, options })` makes the server load the plugin with a dynamic `import()`. The client resolves a relative URL against the page before it sends it.
- **Capabilities:** the server keeps an `@wms-ts/wms130` object, rebuilds it when a layer is added, removed or changed, raises its `updateSequence`, and notifies the client. A change of data alone does not change the capabilities.
- **Messages:** a plugin has messages for what WMS does not define, such as adding a KML document or selecting a placemark. They are typed on both sides.
- **Trust:** a plugin is code that runs with the rights of the page. Load only those that you trust.

## GetMap

1. When the cache has an image for the same request, answer with a copy of it.
2. Otherwise call `render` of each plugin, and stack the images in the order of `layers`, the first at the bottom.
3. Cache the result, and answer with a copy. Sending an `ImageBitmap` as a transferable takes it away from the worker, so the cached one is never sent.

- **Options:** those of `GetMapOptions` in `@wms-ts/request` that make sense without a URL. `bbox` is west/south/east/north for every CRS, so the order of axes does not matter here.
- **Added options:** `pixelRatio`, so that icons and outlines keep their size on dense screens; `cache: false`, for images that are not worth keeping; and a vertical flip.
- **Output:** an `ImageBitmap`, or a `Blob` in the `format` asked for.
- **The image of a plugin stays its own.** The server only draws from it, and never closes, changes or transfers it. The plugin may have it in a cache.
- **Edges:** a plugin has to consider features just outside the box, or icons and thick outlines are cut off where two images meet.
- **Cancelling:** an `AbortSignal` cannot be sent to a worker, so the client sends a message when it is aborted. The worker cannot receive that during a long synchronous draw, so plugins draw in chunks and yield between them.

## Cache

**The server caches finished images only, never those of a single plugin.** Only a plugin knows whether keeping its own drawing is worthwhile.

- **Key:** everything that affects the image: the layers in order, styles, box, size, CRS, dimensions, background, transparency, format, pixel ratio and flip. The box is rounded to a small fraction of a pixel, so that floating-point noise does not cause a miss.
- **Limit:** by memory, dropping what was used longest ago. An uncompressed image of 1920×1080 takes about 8 MB, and four times that at a pixel ratio of 2.
- **Invalidating:** `invalidate` drops every image that has the layer and overlaps the box, and notifies the client with the layer and the box. A feature that moved needs its old and its new bounds, with room for its icon.
- **Bursts:** changes in quick succession are merged into fewer events.
- **Changes during a draw:** an image whose layer is invalidated in its area while it is being drawn is not cached. The client is notified all the same, and can ask again.
- **Refreshing:** the client only learns what is outdated. The caller decides which of its images to request again, and can show the old one until the new one is there, so that nothing flickers.

**Known cost:** when one request has a layer that changes often and one that is expensive to draw, each change draws both. The documentation recommends requesting fast layers as a separate map layer. The expensive plugin can also cache its own output.

## Queries

`getFeatureInfo` takes the options of the GetMap that drew the image, the layers to ask about, and the pixel.

```ts
const results = await client.getFeatureInfo({
  ...mapRequest,
  queryLayers: ["my-kml"],
  i: 120,
  j: 85,
  featureCount: 5,
});
// [{ layer: "my-kml", features: [{ id: "placemark-12", placemark: { … } }] }]
```

- **The plugin decides what a feature is:** an id, a whole placemark, or anything else that the structured clone algorithm can copy. That leaves out functions and the methods of classes.
- **Opt-in:** a layer is `queryable` in the capabilities when its plugin has `featureInfo` and says that it is.
- **Order:** results are grouped by layer, the topmost first.
- **Types:** a plugin exports the type of its features, so that a caller does not get `unknown`.
- **Formats:** a plugin can also list formats such as `text/html`, which the caller chooses with `infoFormat`. The default is the objects of the plugin.
- **`tolerance`:** an extra option, in pixels, since thin lines and small icons are hard to hit.
- **Hovering:** the same request, where each new one aborts the one before.

`getLegendGraphic` and `describeLayer` work the same way, and are optional for a plugin too.

## Errors

Errors have the codes of WMS 1.3.0 where it has one: `LayerNotDefined`, `StyleNotDefined`, `InvalidCRS`, `InvalidFormat`, `LayerNotQueryable`, `InvalidPoint` and `OperationNotSupported`. A plugin that fails to load or throws gives an error that names it, and does not stop the server.

## What the map libraries need

None of this has been tried yet. The prototype confirms it.

- **Leaflet:** an image for each box, drawn on a canvas.
- **Cesium:** bitmaps, probably flipped vertically. It may have no public way to refresh a single tile, in which case its adapter reloads the layer.
- **ArcGIS API for JavaScript 3:** URLs of images. Its adapter makes object URLs of `Blob`s.

## Steps

Each step follows the TDD rules of `AGENTS.md`, apart from the prototype, whose code is thrown away.

1. **Prototype.** Measure what the library itself adds, with a dummy plugin whose drawing takes an adjustable time: the round trip of a message, stacking, copying an image, and a hit in the cache. Do so for one image of the whole screen and for many small ones. Check the needs of the three map libraries.
   - Done when the numbers are in this plan, a hit does not call the plugin, and what the library adds is small enough to pan smoothly. Otherwise stop, and think again.
2. **Core.** The package, the typed messages, the client and the server, GetMap for a plugin passed in directly, both outputs, errors and cancelling.
   - Done when a real browser gets the right pixels from a real worker, for layers stacked in order, with the worker that the client makes and with one passed in; and when the default works in builds of Vite and webpack.
3. **Queries.** GetFeatureInfo.
   - Done when overlapping features of two plugins come back typed, the topmost first, and a layer that is not queryable gives its error.
4. **Plugins.** Dynamic `import()`, adding and removing, capabilities that follow, and messages of plugins.
   - Done when a plugin in a module of its own loads in development and in the build of at least one bundler, and `buildCapabilities` writes the capabilities.
5. **Cache.** The key, the memory limit, invalidating and merged events.
   - Done when tests cover a hit, a miss, an area that does not overlap, and a change during a draw.
6. **A helper to yield.** Plugins that draw in chunks use it to let messages through, which cancelling depends on.
   - Done when aborting stops a long draw of the example plugin.
7. **Legends and DescribeLayer.**
8. **Release.** README, a guide for callers, a guide for authors of plugins, and an example plugin. Remove `private`, and add the package to `docs/scripts/api/packages.ts`.

## Risks

- **First draws are as fast as the plugin.** The cache does nothing for an area that was not drawn before, and a request for the whole screen misses on every pan. The guide for authors of plugins has to say so.
- **One slow plugin blocks the others**, since all share a thread. Start with one worker, and keep the messages free of anything that rules out several.
- **KML in a worker.** `DOMParser` does not exist there, so a plugin that parses XML needs another adapter, such as `@xmlez/adapter-sax`. Copying large objects between threads stalls as well, so such a plugin should also accept a URL or bytes.
- **Loading plugins by URL.** Bundlers do not see a URL that is only known at run time, and a content security policy can block it.

## Open decisions

- [x] Who instantiates the `Worker`? The client by default, and a caller can pass one in instead.
- [ ] Which dependencies? `@wms-ts/wms130`, `@wms-ts/request` and `@wms-ts/parser` are needed for types only. Suggested: ordinary dependencies, imported with `import type`, so that nothing of them is in the bundle.
- [ ] Should a pan at the same scale reuse the pixels that overlap, and draw only the new strips? Suggested: not in the first release.
