<h1 align="center">
  <!-- One image with its own background: a <picture> follows the color scheme of the system, which can differ from the theme of GitHub. -->
  <img src="docs/public/logo-banner.svg" alt="wms-ts" height="120">
</h1>

Typed WMS 1.3.0, 1.1.1, 1.1.0 and 1.0.0 for TypeScript: types generated from the OGC schemas, and a
parser, request builders and feature-info readers on top of them. It is the
layer that a WMS client is built on, and does not fetch anything itself.

**Documentation:** <https://jjwtay.github.io/wms-ts/> has the guides and the API reference.

The packages are on npm. [PLAN.md](PLAN.md) has the milestones, and what may come
next.

## Packages

| Package                                         | What it is                                                                     | Status |
| ----------------------------------------------- | ------------------------------------------------------------------------------ | ------ |
| [`@wms-ts/wms130`](packages/wms130)             | Types for capabilities and service exceptions                                  | Ready  |
| [`@wms-ts/wms111`](packages/wms111)             | Types for the capabilities of WMS 1.1.1 and 1.1.0                              | Ready  |
| [`@wms-ts/wms100`](packages/wms100)             | Types for the capabilities of WMS 1.0.0                                        | Ready  |
| [`@wms-ts/parser`](packages/parser)             | Parses and builds capabilities, parses exceptions and answers to DescribeLayer | Ready  |
| [`@wms-ts/request`](packages/request)           | Builds the URLs of requests                                                    | Ready  |
| [`@wms-ts/feature-info`](packages/feature-info) | Reads the responses to GetFeatureInfo                                          | Ready  |
| [`@wms-ts/epsg`](packages/epsg)                 | The axis order, the unit and the short name of the systems of EPSG             | Ready  |

```ts
import { parseCapabilities, resolveLayer } from "@wms-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const { Service, Capability } = parseCapabilities(xml, domParserAdapter);
const root = Capability.Layer && resolveLayer(Capability.Layer); // with what each layer inherits
```

```ts
import { getMapUrl } from "@wms-ts/request";

const url = getMapUrl("https://example.com/wms", {
  layers: ["roads"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50], // west, south, east, north, for every CRS
  width: 600,
  height: 400,
  format: "image/png",
});
```

## Older versions

WMS 1.3.0 comes first, and is what the functions read and write by default. For a server
that does not have it, versions 1.1.1, 1.1.0 and 1.0.0 work too, from the capabilities to the
map: see [Older versions](packages/parser#older-versions) of `@wms-ts/parser`.

## How it is put together

- `data/epsg/` holds the axis order and the unit of each EPSG code, which `npm run update:epsg` takes from
  [PROJ](https://proj.org), with the license of PROJ.
- `schemas/` holds unmodified copies of the OGC schemas, laid out by their URL.
  Those of the W3C, and the DTDs of WMS 1.1.1 and 1.0.0, do not say under which terms they can be
  copied, so `npm run generate` downloads them.
- `npm run generate` writes the types with
  [`@xmlez/xsd-codegen`](https://github.com/jjwtay/xmlez), into
  `src/generated/` of `packages/wms130`, `packages/wms111` and `packages/wms100`, and the parsers from those types with
  `@xmlez/xml-docs`, into `packages/parser/src/generated/`. `@xmlez/dtd` makes a schema of
  a DTD first.

## Development

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run test:browser # the tests that need a real browser
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # the documentation site, into docs/.vitepress/dist
npm run check       # all of the above but test:browser
```

The conventions are in [AGENTS.md](AGENTS.md). Releases are versioned with
[changesets](https://github.com/changesets/changesets); see
[Contributing](docs/guide/contributing.md#releasing).

## License

[MIT](LICENSE). It covers the code of this repository, and not the XML Schemas in
`schemas/`, which are of the [OGC](https://www.ogc.org/). The axis orders in `data/epsg/`
come from the [EPSG dataset](https://epsg.org) of the IOGP, through PROJ, whose license is
beside them.
