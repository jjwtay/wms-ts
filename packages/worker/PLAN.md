# `@wms-ts/worker` plan

Dec 25, 2026 · @JJ

The design of milestone 9 of the [root plan](../../PLAN.md). The prototype and steps 2 to 6 are done: the [README](README.md) has the API that there is. What is below for the other steps shows the intended shape, and its names can still change.

## The problem

A map with thousands of polygons, images and icons, from KML and similar formats, is too much to draw on the main thread. Drawing it in a web worker helps, but the first design still drew the whole viewport again on every pan, one polygon after another, even when the data had not changed.

## The idea

Emulate a WMS server inside a web worker. Messages take the place of HTTP. A typed client on the main thread has the requests of WMS as methods, and plugins loaded into the worker provide the layers. The worker caches the images that it answers with, so a repeated request costs nothing to draw.

| Part       | Runs in                                | Job                                                                                                   |
| ---------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Client** | Main thread                            | The requests of WMS as typed methods, adding and removing layers, and events when images are outdated |
| **Server** | Worker                                 | Loads plugins, builds the capabilities, answers requests, stacks and caches images                    |
| **Plugin** | Worker, and optionally the main thread | Owns its data, draws its layers, answers queries, says what changed, and has messages of its own      |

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

There is one worker for each client. Any number of maps can use a client, and share its plugins, data and cached images. An app that wants its maps apart creates two clients.

`OffscreenCanvas` is required, which Safari has since 16.4. Without it, creating the client gives a clear error. There is no fallback that draws on the main thread.

## Scope

- **WMS only, without tiles.** A request can have any box, size and CRS: one image for the whole screen, or many small ones. A caller who wants tiles converts x/y/z to boxes, as Leaflet does for WMS. The same tile then gives the same request, which the cache answers. WMTS gets a repository of its own, `wmts-ts`.
- **No map adapters.** Those for Leaflet, Cesium and the ArcGIS API for JavaScript 3 go in another repository. What they need from this package is [below](#what-map-libraries-need).
- **No layers of its own**, apart from a small example. KML, drawn shapes and ship symbols are plugins in libraries of their own.
- **No opinion on the data of a plugin.** How much there is, how often it changes, and how its shapes are found, simplified and drawn are up to the plugin, as is what it caches for itself. There is no spatial index here.
- **No WMS requests over the network.** The server only loads the modules of plugins and of a cache. A plugin can fetch its own data, as the example of a proxy does.

## Plugins

```ts
interface LayerPlugin<Contract> {
  /** What takes time before there are layers. */
  init?(): void | Promise<void>;
  /** The layers for the capabilities, as types of `@wms-ts/wms130`. */
  layers(): readonly Layer[];
  render(request: RenderRequest, signal: AbortSignal): Promise<ImageBitmap | OffscreenCanvas>;
  infoFormats?: readonly string[];
  featureInfo?(
    request: InfoRequest,
    signal: AbortSignal,
  ): Promise<InfoContent<Contract> | undefined>;
  /** Still to come, as is the one after it. */
  legendGraphic?(request: LegendRequest): Promise<ImageBitmap | OffscreenCanvas>;
  describeLayer?(layer: string): LayerDescription;
  /** Every message sent to all plugins, and those sent to this one. */
  onMessage?(message: PluginMessage): void;
  /** Answers a request sent to this plugin. */
  onRequest?(message: RequestMessage<Contract>): Promise<RequestAnswer<Contract>>;
  dispose?(): void;
}

interface PluginHost {
  /** Without `bbox`, the whole layer is outdated; without `style`, all its styles. */
  invalidate(change: { layer: string; style?: string; crs?: string; bbox?: BoundingBox }): void;
  /** The layers or their styles are not the same any more: rebuild the capabilities. */
  layersChanged(): void;
  /** Send a message to every listener on the main thread. */
  send(message: Contract["events"]): void;
}
```

- **Loading:** `client.addLayer({ url, options })` makes the server load the plugin with a dynamic `import()`. The client resolves a relative URL against the page before it sends it.
- **A class, or a closure:** the default export of a plugin's module is a class that implements `LayerPlugin`, and the server makes it with `new Plugin(host, options)`. `init` is there because a constructor cannot wait. A function that returns the plugin works too, and can be `async` instead. There is no helper such as `definePlugin`, which did nothing but give types. The module of a cache works the same way.
- **Capabilities:** the server keeps an `@wms-ts/wms130` object, rebuilds it when a layer is added, removed or changed, raises its `updateSequence`, and notifies the client. A change of data alone does not change the capabilities.
- **Contract:** one interface has the options, messages, requests, events and feature info of a plugin, and gives both sides their types.
- **Instances:** each `addLayer` makes an instance of its own, with its own data. The same plugin can be added more than once.
- **Names:** the plugin names its layers. One that can be added twice takes a name in its options. When a name is taken, `addLayer` fails with an error that has the name, and the layers that are there stay as they are.
- **CRS:** a plugin lists what it can draw in the `CRS` of its layers, as WMS has it. The type cannot require one, so `addLayer` checks that every named layer has or inherits at least one. The server rejects any other CRS with `InvalidCRS` without calling the plugin, and never reprojects.
- **Styles:** a plugin lists its named styles in its layers, and a request chooses one with `styles`. Anything else about how a layer looks, such as a color that the user picks, is a message of the plugin.
- **Trust:** a plugin is code that runs with the rights of the page. Load only those that you trust.

### Changes to styles

Styles can change at any time, as layers can.

- **Added:** the plugin calls `layersChanged`. The cached images are still right, and stay.
- **Removed:** the same, and the server drops the images that have the style and notifies the client.
- **Drawn differently:** only the plugin knows, so it calls `invalidate`, with the `style` when it is only one. When another style becomes the default, it invalidates the layer.

### Messages

Messages are for what WMS does not define, such as adding a KML document, or the camera of a 3D map.

```ts
client.send({ type: "camera:changed", camera }); // to every plugin, without an answer
layer.send({ type: "kml:highlight", id }); // to one plugin, without an answer
const added = await layer.request({ type: "kml:add", kml }); // to one plugin, which answers

client.on("message", ({ from, message }) => {}); // from every plugin
layer.on("message", (message) => {}); // from one plugin
```

- **Everyone can listen, in both directions.** A plugin ignores what is not for it. On the main thread, the events of the library, such as outdated images and changed capabilities, are open to every listener as well.
- **Only the answer to a `request` is private** to the code that asked. A plugin can send a message besides, such as `kml:added`.
- **Do not change a message.** All the plugins get the same object, since it is copied to the worker once.
- **Types have a prefix**, such as `kml:`, so that no plugin reacts to the message of another by accident.

### The client half

A plugin can have a second half on the main thread, which hides its messages behind methods. A simple plugin does without, and is loaded with `addLayer`.

```ts
const kml = await client.use(kmlPlugin({ name: "my-kml" })); // loads the worker half too
await kml.add(document); // sends "kml:add" and waits for the answer
```

## GetMap

1. When the cache has an image for the same request, answer with a copy of it.
2. Otherwise call `render` of each plugin, wait for all of them, and stack the images in the order of `layers`, the first at the bottom.
3. Cache the result, and answer with a copy. Sending an `ImageBitmap` as a transferable takes it away from the worker, so the cached one is never sent.

- **Options:** those of `GetMapOptions` in `@wms-ts/request` that make sense without a URL. `bbox` is west/south/east/north for every CRS, so the order of axes does not matter here.
- **Added options:** `pixelRatio`, so that icons and outlines keep their size on dense screens; `cache: false`, for images that are not worth keeping; and a vertical flip.
- **Background:** transparent by default, since the images go over a map. WMS has `FALSE`.
- **Output:** an `ImageBitmap`, or a `Blob` in the `format` asked for.
- **One layer is not stacked:** its image is copied, unless the request has a background or a flip. Stacking is most of what the library adds.
- **The image of a plugin stays its own.** The server only draws from it, and never closes, changes or transfers it. The plugin may have it in a cache.
- **Edges:** a plugin has to consider features just outside the box, or icons and thick outlines are cut off where two images meet.
- **Cancelling:** an `AbortSignal` cannot be sent to a worker, so the client sends a message when it is aborted. The worker cannot receive that during a long synchronous draw, so plugins draw in chunks and yield between them. The helper to yield uses a `MessageChannel`, for the reasons [below](#results-of-the-prototype).

### Time limits

`timeoutMs` is an option of the client, for every request, and of each request, which overrides it. There is no limit by default.

```ts
const client = new WmsWorkerClient({ onLayerError: "fail", timeoutMs: 5000 });
await client.getMap({ ...request, timeoutMs: 1000 });
```

- **It counts from the call**, so waiting for other requests is part of it. When it runs out, the plugins that are still drawing are aborted, and their layers have failed, as described under [Errors](#errors).
- **With `"fail"`** the client keeps the time itself, so the error comes on time even when the worker is busy.
- **With `"draw-rest"`** the worker has to stack what is ready, so the image can come later than the limit when a plugin does not yield.

## Cache

**The server caches finished images only, never those of a single plugin.** Only a plugin knows whether keeping its own drawing is worthwhile. That goes for slow caches too, such as one on disk for the images of a server on the web.

- **An interface:** a cache has `get`, `set`, `delete` and `entries`, as a `Map` does. The client can give the URL of a module that makes one, which the worker loads with a dynamic `import()`, as it does a plugin. The default is a small LRU cache of this package, up to 256 MiB, so that there is no dependency.
- **It only keeps images.** The server makes the keys, decides what is still right, and copies. So no cache can give an image that is outdated.
- **It answers at once.** Only rendering is asynchronous.
- **It cannot break a map.** Maps do not wait for it to load. When it fails, the client gets an error, and the server goes on without it for good, since it may not have dropped what is outdated.
- **Key:** everything that affects the image: the layers in order, styles, box, size, CRS, dimensions, background, transparency, format, pixel ratio and flip. The box is rounded to about a hundredth of a pixel, so that floating-point noise does not cause a miss.
- **Invalidating:** `invalidate` drops every image that has the layer and overlaps the box, and notifies the client with the layer and the box. It goes for the layers inside of the layer, and for the one around it. When it cannot be known whether an image is affected, it is dropped: for a box in another CRS, and for an image of the default style. The CRS is part of the key, so switching between two drops nothing. But a change of data also drops the images of the layer in the CRSs that the box is not in, which is a known cost for two maps in different ones. A feature that moved needs its old and its new bounds, with room for its icon.
- **No restraints:** each `invalidate` is one event, at once. It is up to plugins to call it sensibly, and to apps to throttle or debounce their requests.
- **Changes during a draw:** an image whose layer is invalidated in its area while it is being drawn is not cached. The client is notified all the same, and later requests draw a new one.
- **The same request at the same time** shares one drawing. Each has its own time limit and can be aborted on its own; the drawing stops when nobody waits for it any more. With `cache: false`, nothing is shared.
- **Refreshing:** the client only learns what is outdated. The caller decides which of its images to request again, and can show the old one until the new one is there, so that nothing flickers.

**Known cost:** when one request has a layer that changes often and one that is expensive to draw, each change draws both. The documentation recommends requesting fast layers as a separate map layer. The expensive plugin can also cache its own output.

## Queries

`getFeatureInfo` takes the options of the GetMap that drew the image, the pixel, and a format. WMS defines the request, and leaves what a server answers to the server, so there is no type for it in `@wms-ts/wms130`, and nothing is built in here either.

- **The format decides what the content is.** A plugin lists its formats, which the capabilities have, and its contract has the type of each. It can be anything that the structured clone algorithm copies, and a format can have a name of the plugin's own.
- **Two ways to ask, one function to write.** `getFeatureInfo` of an added plugin asks only its layers, and has the types of its contract. It is the usual choice. That of the client asks the layers of any plugin at once, as a WMS server does, and its content is `unknown`.
- **One answer for each layer**, the topmost first. A server gives one document, but documents of formats that are not known here cannot be merged.
- **Nothing there:** the plugin gives `undefined`, and the layer is left out.
- **Which layers:** `queryLayers`, which WMS requires, can be left out. Then those that cannot be queried are skipped. One that is named and cannot be queried is an error, whatever `onLayerError` is.
- **`onLayerError`** applies to a layer that fails, takes too long, or does not have the format. Each plugin has formats of its own, so the last is not a mistake in the request.
- **`featureCount`** is passed on, and what comes back is not counted.
- **How near a click has to be** is up to the plugin. WMS has no option for it.
- **Nothing is cached.**

`getLegendGraphic` and `describeLayer` are still to come, and are optional for a plugin too.

## Errors

Errors have the codes of WMS 1.3.0 where it has one: `LayerNotDefined`, `StyleNotDefined`, `InvalidCRS`, `InvalidFormat`, `LayerNotQueryable`, `InvalidPoint` and `OperationNotSupported`. A plugin that fails to load or throws gives an error that names it, and does not stop the server.

`onLayerError`, an option of the client, says what GetMap does when a layer fails or takes too long:

- **`"fail"`**, the default: the whole request fails, as with most WMS servers, with an error that names the layer.
- **`"draw-rest"`**: the image has the other layers, and comes with a report of those that are missing. It is not cached, so the next request tries again.

A request that is wrong in itself, such as one with an unknown layer or CRS, always fails.

## What map libraries need

Layers for map libraries are not part of this work. Two options are there for them: `flipY`, since WebGL wants textures upside down, as Cesium does, and a `Blob`, for those that take the URL of an image, as the ArcGIS API for JavaScript 3 does.

## Results of the prototype

Dec 25, 2026, in headless Chromium 161 on Linux (WSL2), **without a GPU**. Medians in milliseconds, from the call until the image is drawn on the main thread. The dummy plugin draws one rectangle, so its time is mostly that of making and sending an image.

| Request                              | 256×256 | 1920×1080 | 3840×2160 |
| ------------------------------------ | ------- | --------- | --------- |
| Plugin alone, without the library    | 0.2     | 7.0       | 20.5      |
| One layer, not stacked, not cached   | 0.4     | 6.7       | 19.4      |
| One layer, stacked, not cached       | 0.5     | 16.4      | 55.9      |
| One layer, stacked and cached        | 0.7     | 20.2      | 75.0      |
| Three layers, stacked and cached     | 1.1     | 31.6      | 113.3     |
| **From the cache**                   | 0.1     | 6.3       | 26.1      |
| One layer as a PNG `Blob`, not drawn | 1.0     | 17.4      | 66.7      |

- **A message** there and back takes 0.1 ms.
- **A screen of 54 small images** takes 1130 ms the first time, with a plugin that needs 20 ms for each, and 10 ms from the cache. The plugin is not called again.
- **It is fast enough to pan**, for small images and for a whole screen of 1920×1080 from the cache: both fit in a frame of 16.7 ms. A whole screen of 3840×2160 does not, even from the cache.
- **Copying** the cached image with `createImageBitmap` is faster than with a canvas: 6.3 ms against 10.7 ms at 1920×1080.
- **The PNG is a best case**, since the picture is almost empty.

How a plugin yields matters, for a draw of 300 ms in chunks of 5 ms that is aborted after 50 ms:

| Yield with           | Aborting works | The whole draw takes |
| -------------------- | -------------- | -------------------- |
| Nothing              | No             | 300 ms               |
| `scheduler.yield()`  | No             | 301 ms               |
| `setTimeout`         | Yes            | 521 ms               |
| **`MessageChannel`** | Yes            | 301 ms               |

`scheduler.yield()` continues before messages that are waiting, so it does not help here.

**Not measured:** a computer with a GPU, Firefox and Safari, a real plugin, and memory.

## Steps

Each step follows the TDD rules of `AGENTS.md`, apart from the prototype, whose code is thrown away.

1. **Prototype.** (Done, on the branch `worker-prototype`.) Measure what the library itself adds, with a dummy plugin whose drawing takes an adjustable time: the round trip of a message, stacking, copying an image, and a hit in the cache. Do so for one image of the whole screen and for many small ones. Check the needs of the three map libraries.
   - Done when the numbers are in this plan, a hit does not call the plugin, and what the library adds is small enough to pan smoothly. Otherwise stop, and think again.
2. **Core.** (Done.) The package, the typed messages, the client and the server, GetMap for a plugin passed in directly, both outputs, errors with both values of `onLayerError`, time limits and cancelling.
   - Done when a real browser gets the right pixels from a real worker, for layers stacked in order, with the worker that the client makes and with one passed in; and when the default works in builds of Vite and webpack.
3. **Queries.** (Done.) GetFeatureInfo.
   - Done when two plugins answer the same request, the topmost first, with the types of their contracts, and a layer that is not queryable gives its error.
4. **Plugins.** (Done, with step 2.) Dynamic `import()`, instances, adding and removing, checks of names and CRS, capabilities and styles that follow, messages in both directions, and the client half.
   - Done when a plugin in a module of its own loads in development and in the build of at least one bundler, and `buildCapabilities` writes the capabilities.
5. **Cache.** (Done.) The interface and the LRU cache, the key, invalidating, shared drawings, and an example of a plugin that is a proxy for a WMS server on the web.
   - Done when tests cover a hit, a miss, an area that does not overlap, and a change during a draw.
6. **A helper to yield.** (Done, with step 2.) Plugins that draw in chunks use it to let messages through, which cancelling depends on.
   - Done when aborting stops a long draw of the example plugin.
7. **Legends and DescribeLayer.**
8. **Release.** README, a guide for callers, and a guide for authors of plugins. Remove `private`, and add the package to `docs/scripts/api/packages.ts`.

## Risks

- **First draws are as fast as the plugin.** The cache does nothing for an area that was not drawn before, and a request for the whole screen misses on every pan. The guide for authors of plugins has to say so.
- **One slow plugin blocks the others**, since all share a thread. Start with one worker, and keep the messages free of anything that rules out several.
- **KML in a worker.** `DOMParser` does not exist there, so a plugin that parses XML needs another adapter, such as `@xmlez/adapter-sax`. Copying large objects between threads stalls as well, so such a plugin should also accept a URL or bytes.
- **Loading plugins by URL.** Bundlers do not see a URL that is only known at run time, and a content security policy can block it.

## Open decisions

- [x] Who instantiates the `Worker`? The client by default, and a caller can pass one in instead.
- [ ] Which dependencies? `@wms-ts/parser` will be needed too, for the type of the answer of DescribeLayer. So far `@wms-ts/wms130` and `@wms-ts/request` are ordinary dependencies, imported with `import type`, so that nothing of them is in the bundle.
- [ ] Should a pan at the same scale reuse the pixels that overlap, and draw only the new strips? Suggested: not in the first release.
