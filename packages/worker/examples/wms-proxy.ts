/**
 * An example of a plugin: a proxy for a WMS 1.3.0 server on the web. Its layers can then be
 * drawn in one map with those of other plugins. The server has to allow requests of your page
 * (CORS).
 *
 * To use it, build it as a module of its own, with the packages that it imports.
 */
import { findOperation, parseCapabilities, parseException } from "@wms-ts/parser";
import { getCapabilitiesUrl, getFeatureInfoUrl, getMapUrl } from "@wms-ts/request";
import type { Layer } from "@wms-ts/wms130";
// `DOMParser` is not there in a worker.
import { saxAdapter as adapter } from "@xmlez/adapter-sax";

import type {
  InfoRequest,
  LayerPlugin,
  PluginContract,
  PluginHost,
  PluginImage,
  RenderRequest,
} from "../src/plugin.js";

export interface WmsProxyContract extends PluginContract {
  readonly options: {
    /** The URL of the server. */
    readonly url: string;
    /** Is put before the name of each layer, so that it is not that of another plugin. */
    readonly prefix?: string;
  };
  /** In any format of the server, the text that it gives. `@wms-ts/feature-info` reads GML. */
  readonly info: Readonly<Record<string, string>>;
}

const FORMAT = "image/png";

/** Fetches, and throws unless the server says that all is well. */
async function get(url: string, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(url, signal === undefined ? {} : { signal });
  if (!response.ok) {
    throw new Error(`the server answered with status ${response.status}`);
  }
  return response;
}

/**
 * What the server says went wrong. It does so in XML, often with a status that says that nothing
 * did.
 */
function exceptionOf(xml: string): Error {
  const { ServiceException = [] } = parseException(xml, adapter);
  return new Error(ServiceException.map(({ value }) => value.trim()).join("; "));
}

/** The layer with `prefix` before its name, and before those of the layers inside of it. */
function renamed(layer: Layer, prefix: string, canQuery: boolean): Layer {
  return {
    ...layer,
    // A server can say so, and not have the operation.
    ...(!canQuery && { queryable: false }),
    ...(layer.Name !== undefined && { Name: prefix + layer.Name }),
    ...(layer.Layer !== undefined && {
      Layer: layer.Layer.map((child) => renamed(child, prefix, canQuery)),
    }),
  };
}

export default class WmsProxy implements LayerPlugin<WmsProxyContract> {
  readonly #url: string;
  readonly #prefix: string;
  #layers: readonly Layer[] = [];
  #mapUrl: string;
  #infoUrl: string;
  #infoFormats: readonly string[] = [];

  constructor(
    _host: PluginHost<WmsProxyContract>,
    { url, prefix = "" }: WmsProxyContract["options"],
  ) {
    this.#url = url;
    this.#prefix = prefix;
    this.#mapUrl = url;
    this.#infoUrl = url;
  }

  /** Asks the server what it has. */
  async init(): Promise<void> {
    const answer = await get(getCapabilitiesUrl(this.#url));
    const capabilities = parseCapabilities(await answer.text(), adapter);
    const info = findOperation(capabilities, "GetFeatureInfo");
    this.#mapUrl = findOperation(capabilities, "GetMap")?.url ?? this.#url;
    this.#infoUrl = info?.url ?? this.#url;
    this.#infoFormats = info?.formats ?? [];
    const root = capabilities.Capability.Layer;
    if (root !== undefined) {
      this.#layers = [renamed(root, this.#prefix, this.#infoFormats.length > 0)];
    }
  }

  get infoFormats(): readonly string[] {
    return this.#infoFormats;
  }

  layers(): readonly Layer[] {
    return this.#layers;
  }

  async render(request: RenderRequest, signal: AbortSignal): Promise<PluginImage> {
    const url = getMapUrl(this.#mapUrl, { ...this.#mapOf(request), transparent: true });
    const response = await get(url, signal);
    if (response.headers.get("content-type")?.startsWith("image/") !== true) {
      throw exceptionOf(await response.text());
    }
    return createImageBitmap(await response.blob());
  }

  async featureInfo(
    { infoFormat, i, j, featureCount, ...request }: InfoRequest,
    signal: AbortSignal,
  ): Promise<string> {
    const pixel = { infoFormat, i, j, featureCount };
    const url = getFeatureInfoUrl(this.#infoUrl, { ...this.#mapOf(request), ...pixel });
    const text = await (await get(url, signal)).text();
    if (/<(?:\w+:)?(?:ServiceExceptionReport|WMTException)\b/.test(text)) {
      throw exceptionOf(text);
    }
    return text;
  }

  /** The map to ask the server for, which knows the layer without the prefix. */
  #mapOf({ layer, style = "", pixelRatio: _pixelRatio, ...map }: RenderRequest) {
    const layers = [layer.slice(this.#prefix.length)];
    return { ...map, layers, styles: [style], format: FORMAT };
  }
}
