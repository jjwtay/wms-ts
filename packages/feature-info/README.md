# @wms-ts/feature-info

Reads the answers to GetFeatureInfo into features: GML feature collections, and the
`msGMLOutput` of MapServer.

```sh
npm install @wms-ts/feature-info @gml-ts/parser @xmlez/adapter-domparser
```

`@gml-ts/parser` is a peer dependency, so that your application has one copy of it.

```ts
import { featuresOf } from "@gml-ts/parser";
import { parseFeatureInfo } from "@wms-ts/feature-info";
import { domParserAdapter } from "@xmlez/adapter-domparser";

const document = parseFeatureInfo(xml, domParserAdapter);

for (const { feature, parents } of featuresOf(document)) {
  feature.name; // "cities_feature"
  feature.properties; // [{ kind: "text", name: "NAME", text: "London", ... }, ...]
  parents.at(-1)?.name; // "cities_layer", of MapServer
}
```

There are no features when nothing is at the pixel.

In Node.js, use `fastXmlParserAdapter` of `@xmlez/adapter-fast-xml-parser` instead.

## GeoJSON

The result is a document of [`@gml-ts/parser`](https://jjwtay.github.io/gml-ts/packages/parser),
so [`@gml-ts/geojson`](https://jjwtay.github.io/gml-ts/packages/geojson) converts it:

```ts
import { toGeoJson } from "@gml-ts/geojson";

const { features } = toGeoJson(document);
```

Two things to know:

- GeoJSON is in longitude and latitude. For a map in another system, such as
  `EPSG:3857`, give `toGeoJson` a `reproject` function, or `reproject: false` to keep
  the coordinates.
- Many servers give only the box of a feature. Its `geometry` is then `null`, and the
  box is in the `boundedBy` of the feature of `featuresOf`.

## Which format to ask for

The WMS standard leaves the format open. Look for one of GML in the `Format` of
`Capability.Request.GetFeatureInfo`, such as `application/vnd.ogc.gml`, and give it to
`getFeatureInfoUrl` of [`@wms-ts/request`](../request) as `infoFormat`.

| Answer                                               | What happens                                           |
| ---------------------------------------------------- | ------------------------------------------------------ |
| A GML feature collection                             | Is read                                                |
| `<msGMLOutput>` of MapServer                         | Is read, as a collection of layers with features       |
| `<ServiceExceptionReport>`                           | Throws the `ServiceExceptionError` of `@gml-ts/parser` |
| Other XML, such as the `text/xml` of ArcGIS and QGIS | Throws an `UnsupportedFeatureInfoError`                |
| Plain text, HTML or JSON                             | Is not for this package; what is not XML throws        |

## MapServer

MapServer can give its elements other names. Layers and features are told by their
place, so theirs do not matter. For another root element, name it:

```ts
parseFeatureInfo(xml, domParserAdapter, { mapServerRoot: "MyOutput" });
```

The other options are those of `parseGml`, such as `errors: "report"` for geometries that
are not valid. The paths in its reports have a `featureMember` around each layer and
feature, which MapServer does not write.
