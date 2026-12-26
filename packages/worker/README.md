# @wms-ts/worker

A WMS server that runs in a web worker, and its client. Plugins draw the layers, off the main thread. It makes no requests to WMS servers on the web.

**Not published yet:** legends and DescribeLayer are still to come. [PLAN.md](PLAN.md) has the steps.

## The client

```ts
import { WmsWorkerClient } from "@wms-ts/worker";

const client = new WmsWorkerClient({ onLayerError: "fail", timeoutMs: 5000 });
const squares = await client.addLayer<SquareContract>({
  url: "/plugins/square.js",
  options: { name: "squares", color: "#ff0000" },
});

const { image } = await client.getMap({
  layers: ["squares"],
  crs: "EPSG:3857",
  bbox: [0, 0, 1_000_000, 1_000_000], // west, south, east, north, for every CRS
  width: 256,
  height: 256,
});
```

The image is an `ImageBitmap`, or a `Blob` when there is a `format`. It is transparent, unless there is a `bgcolor` or `transparent` is `false`. A `signal` aborts the request.

| Option of the client | What it does                                                                                          | Default      |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ------------ |
| `onLayerError`       | `"fail"` rejects a map with a layer that fails; `"draw-rest"` leaves it out, and says so in `failed`  | `"fail"`     |
| `timeoutMs`          | How long a map can take. A request can have its own                                                   | No limit     |
| `worker`             | A `Worker` of yours that runs `@wms-ts/worker/server`, when the client does not find that file itself | A new worker |
| `title`              | The title in the capabilities                                                                         |              |

The option `cache` is [below](#the-image-cache).

`getCapabilities()` gives the capabilities as the types of [`@wms-ts/wms130`](../wms130), with the layers that there are now.

### What is at a pixel

`getFeatureInfo` takes the options of the map that is shown, with the pixel and a format. Ask through a plugin to get the types of its contract:

```ts
const { answers } = await squares.getFeatureInfo({
  ...map,
  infoFormat: "application/geo+json",
  i: 120, // from the left
  j: 85, // from the top
});
const feature = answers[0]?.content; // a Feature, as the contract says
```

Or ask all layers of the map at once, whatever plugins they are of. WMS leaves it open what a server answers, so `content` is `unknown` here:

```ts
const { answers, failed } = await client.getFeatureInfo({ ...map, infoFormat: "text/html", i, j });
```

- **`answers`** has the topmost layer first. A layer that has nothing at the pixel is left out.
- **`queryLayers`** says which layers to ask. Without it, all are asked that can be queried.
- **`featureCount`** is passed on to the plugins, and is 1 by default.
- **`onLayerError`** applies here too, also to a layer that does not have the format: with `"draw-rest"`, it is in `failed`.
- **`signal`** aborts it, such as for the next position of the pointer. Answers are never cached.

### Events

```ts
client.on("outdated", ({ layer, crs, bbox }) => {}); // ask for these images again
client.on("capabilities", () => {}); // layers or styles were added or removed
client.on("message", ({ from, message }) => {}); // a message of any plugin
client.on("error", (error) => {}); // a plugin failed outside of a request
```

Each gives a function that stops listening.

### Messages

```ts
client.send({ type: "camera:changed", height: 1000 }); // to every plugin
squares.send({ type: "square:color", color: "#0000ff" }); // to this one
const { area } = await squares.request({ type: "square:area" }); // to this one, which answers
squares.on("message", (message) => {}); // from this one
await squares.remove();
```

## A plugin

A class that implements `LayerPlugin`. It is the default export of a module, which the worker loads with `import()`. It runs with the rights of the page, so only load one that you trust.

```ts
import type {
  InfoRequest,
  LayerPlugin,
  PluginHost,
  PluginImage,
  PluginMessage,
  RenderRequest,
} from "@wms-ts/worker/plugin";
import type { Layer } from "@wms-ts/wms130";
import type { Feature } from "geojson";

/** What the two sides say to each other. */
export interface SquareContract {
  options: { name: string; color: string };
  messages: { type: "square:color"; color: string };
  requests: { "square:area": { message: object; answer: { area: number } } };
  events: { type: "square:colored" };
  info: { "text/html": string; "application/geo+json": Feature };
}

export default class SquarePlugin implements LayerPlugin<SquareContract> {
  readonly infoFormats = ["text/html", "application/geo+json"] as const;
  readonly #host: PluginHost<SquareContract>;
  readonly #name: string;
  #color: string;

  constructor(host: PluginHost<SquareContract>, options: SquareContract["options"]) {
    this.#host = host;
    this.#name = options.name;
    this.#color = options.color;
  }

  layers(): readonly Layer[] {
    return [
      { kind: "Layer", Name: this.#name, Title: "Squares", queryable: true, CRS: ["EPSG:3857"] },
    ];
  }

  render({ width, height }: RenderRequest): PluginImage {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (context !== null) {
      context.fillStyle = this.#color;
      context.fillRect(0, 0, width, height);
    }
    return canvas;
  }

  onMessage(message: PluginMessage): void {
    // Messages to every plugin come here too, so look at the type.
    if (message.type === "square:color") {
      this.#color = (message as SquareContract["messages"]).color;
      this.#host.invalidate({ layer: this.#name });
      this.#host.send({ type: "square:colored" });
    }
  }

  onRequest(): { area: number } {
    return { area: 1 };
  }

  featureInfo({ infoFormat, bbox: [west, south, east, north] }: InfoRequest): string | Feature {
    const coordinates = [(west + east) / 2, (south + north) / 2];
    return infoFormat === "text/html"
      ? `<b>${this.#name}</b>`
      : { type: "Feature", properties: {}, geometry: { type: "Point", coordinates } };
  }
}
```

- **`init`** can be there for what takes time, such as loading data, since a constructor cannot wait. The worker waits for it before it reads the layers. When it fails, so does `addLayer`.
- **`render`** gives an image of just the size that was asked for. It stays the plugin's, which can keep it to give it again.
- **`featureInfo`** says what is at a pixel, for a layer with `queryable: true`, or gives `undefined` when there is nothing. What it gives is up to the plugin, in any format that `infoFormats` has, even one of its own. One that others know, such as `application/geo+json`, lets an application use the layer without knowing the plugin. It has to be something that can be sent from a worker, so no functions.
- **`host.invalidate`** says that images are not right any more, for a whole layer or for a `bbox`.
- **`host.layersChanged`** says that `layers` gives something else now.
- **Long draws** should be in chunks, with `await yieldToMessages()` and `signal.throwIfAborted()` between them. The worker cannot do anything else in the meantime.

A plugin can also be a closure: a function that gives an object with the same methods. It can be `async`, so it does not need `init`:

```ts
import type { PluginFactory } from "@wms-ts/worker/plugin";

const squares: PluginFactory<SquareContract> = async (_host, { name }) => {
  const image = await createImageBitmap(await (await fetch("/square.png")).blob());
  return {
    layers: () => [{ kind: "Layer", Name: name, Title: "Squares", CRS: ["EPSG:3857"] }],
    render({ width, height }) {
      const canvas = new OffscreenCanvas(width, height);
      canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
      return canvas;
    },
  };
};
export default squares;
```

A plugin can also have a half on the main thread, which hides its messages:

```ts
const square =
  (name: string): ClientPlugin<{ paint: (color: string) => void }> =>
  async (client) => {
    const options = { name, color: "#ff0000" };
    const layer = await client.addLayer<SquareContract>({ url: "/plugins/square.js", options });
    return { paint: (color) => layer.send({ type: "square:color", color }) };
  };

const squares = await client.use(square("squares"));
squares.paint("#0000ff");
```

### Examples

[`examples/wms-proxy.ts`](examples/wms-proxy.ts) has the layers of a WMS server on the web, so that one map can have those and your own. It passes on what is at a pixel as the server says it. That server has to allow requests of your page (CORS). It reads XML with `@xmlez/adapter-sax`, since a worker has no `DOMParser`.

## The image cache

Finished images are kept, and given again for the same request. When the same request comes while its image is still being drawn, both get the one drawing. An image that misses a layer is not kept.

```ts
new WmsWorkerClient(); // up to 256 MiB, and drops what was used longest ago
new WmsWorkerClient({ cache: { maxBytes: 64_000_000 } });
new WmsWorkerClient({ cache: { url: "/my-cache.js", options: {} } }); // your own
new WmsWorkerClient({ cache: false }); // none

await client.getMap({ ...map, cache: false }); // always draws its own
```

An image takes 4 bytes for each pixel, so 256 MiB are about 1000 images of 256 × 256, or 32 of 1920 × 1080.

When a plugin calls `host.invalidate`, the images of that area are dropped, and the client gets an `outdated` event at once, for each call. Nothing is held back or merged. A plugin does well to call it only as often as it makes sense for its data, and an app to throttle or debounce what it asks for again. Ask for a layer that changes often in a map of its own, so that the others do not have to be drawn with it.

### Your own cache

A class that implements `ImageCache`, as the default export of a module, or a function that makes one. It only keeps images: the server decides which are still right, and deletes the others. A `Map` would do. This one uses the package [`lru-cache`](https://www.npmjs.com/package/lru-cache):

```ts
import type { CachedImage } from "@wms-ts/worker/plugin";
import { LRUCache } from "lru-cache";

export default class MyCache extends LRUCache<string, CachedImage> {
  constructor() {
    super({
      maxSize: 64_000_000,
      sizeCalculation: ({ bytes }) => bytes,
      dispose: ({ image }) => {
        if (image instanceof ImageBitmap) image.close(); // frees its memory at once
      },
    });
  }
}
```

It has to answer at once, and not with a promise. Maps do not wait for it to load. When it cannot be loaded or throws an error, the client gets an `error` event with the code `CacheFailed`, and maps are drawn without a cache from then on.

## Errors

What goes wrong in the worker is a `WmsWorkerError`, with a `code` such as `LayerNotDefined`, `InvalidCRS`, `PluginFailed` or `Timeout`, and the `layer` that it is about.

## Browsers

It needs `OffscreenCanvas`, which Safari has since 16.4.
