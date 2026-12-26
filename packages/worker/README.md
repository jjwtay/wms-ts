# @wms-ts/worker

A WMS server that runs in a web worker, and its client. Plugins draw the layers, off the main thread. It makes no requests to WMS servers on the web.

**Not published yet:** caching, GetFeatureInfo, legends and DescribeLayer are still to come. [PLAN.md](PLAN.md) has the steps.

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

`getCapabilities()` gives the capabilities as the types of [`@wms-ts/wms130`](../wms130), with the layers that there are now.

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

The default export of a module, which the worker loads with `import()`. It runs with the rights of the page, so only load one that you trust.

```ts
import { definePlugin } from "@wms-ts/worker/plugin";

/** What the two sides say to each other. */
export interface SquareContract {
  options: { name: string; color: string };
  messages: { type: "square:color"; color: string };
  requests: { "square:area": { message: object; answer: { area: number } } };
  events: { type: "square:colored" };
}

export default definePlugin<SquareContract>((host, options) => {
  let { color } = options;
  return {
    layers: () => [{ kind: "Layer", Name: options.name, Title: "Squares", CRS: ["EPSG:3857"] }],
    render({ width, height }) {
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d");
      if (context !== null) {
        context.fillStyle = color;
        context.fillRect(0, 0, width, height);
      }
      return canvas;
    },
    onMessage(message) {
      // Messages to every plugin come here too, so look at the type.
      if (message.type === "square:color") {
        ({ color } = message as SquareContract["messages"]);
        host.invalidate({ layer: options.name });
        host.send({ type: "square:colored" });
      }
    },
    onRequest: () => ({ area: 1 }),
  };
});
```

- **`render`** gives an image of just the size that was asked for. It stays the plugin's, which can keep it to give it again.
- **`host.invalidate`** says that images are not right any more, for a whole layer or for a `bbox`.
- **`host.layersChanged`** says that `layers` gives something else now.
- **Long draws** should be in chunks, with `await yieldToMessages()` and `signal.throwIfAborted()` between them. The worker cannot do anything else in the meantime.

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

## Errors

What goes wrong in the worker is a `WmsWorkerError`, with a `code` such as `LayerNotDefined`, `InvalidCRS`, `PluginFailed` or `Timeout`, and the `layer` that it is about.

## Browsers

It needs `OffscreenCanvas`, which Safari has since 16.4.
