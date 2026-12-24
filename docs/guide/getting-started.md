# Getting started

The packages are not on npm yet. Once they are, install the parser and an XML
adapter, which reads and writes the XML itself:

```sh
npm install @wms-ts/parser @xmlez/adapter-domparser       # for a web page
npm install @wms-ts/parser @xmlez/adapter-fast-xml-parser # for Node.js
```

The packages are ES modules only: load them with `import` or `import()`.

## Read what a server offers

wms-ts does not fetch. Ask the server for version 1.3.0, and give the text of the
response to `parseCapabilities`:

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const response = await fetch(
  "https://example.com/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities",
);
const { Service, Capability } = parseCapabilities(await response.text(), domParserAdapter);

console.log(Service.Title, Capability.Request.GetMap.Format);
```

## List the layers

Layers are in layers, and inherit from those around them. `resolveLayer` fills that
in, so that each layer can be used on its own:

```ts
import type { Layer } from "@wms-ts/wms130";

function named(layer: Layer): readonly Layer[] {
  return [...(layer.Name === undefined ? [] : [layer]), ...(layer.Layer ?? []).flatMap(named)];
}

const layers = Capability.Layer === undefined ? [] : named(resolveLayer(Capability.Layer));
```

Only a layer with a `Name` can be asked for in a map.

See [`@wms-ts/parser`](/packages/parser) for exceptions, older versions, and what
happens with content that cannot be read.
