# @wms-ts/feature-info

Reads the answers to GetFeatureInfo into features: GML feature collections, the
`msGMLOutput` of MapServer, and the XML of ArcGIS Server.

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

The answers of WMTS servers are read too: most give the same GML, with or without the
`<FeatureInfoResponse>` of that standard around it.

In Node.js 22 or later, use `saxAdapter` of `@xmlez/adapter-sax` instead, and in Node.js 20
`fastXmlParserAdapter` of `@xmlez/adapter-fast-xml-parser`.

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

The WMS standard leaves the format open. `featureInfoFormat` picks the newest GML of
those that the server has. MapServer, for one, gives geometries in GML 3 and leaves them
out of `application/vnd.ogc.gml`. ArcGIS Server has no GML, so for it this is
`application/vnd.esri.wms_featureinfo_xml`.

```ts
import { featureInfoFormat } from "@wms-ts/feature-info";
import { findOperation } from "@wms-ts/parser";
import { getFeatureInfoUrl } from "@wms-ts/request";

const info = findOperation(capabilities, "GetFeatureInfo");
const infoFormat = info && featureInfoFormat(info.formats); // undefined without one that can be read
if (info && infoFormat) {
  const url = getFeatureInfoUrl(info.url, { ...map, infoFormat, i, j });
}
```

| Answer                                           | What happens                                           |
| ------------------------------------------------ | ------------------------------------------------------ |
| A GML feature collection                         | Is read                                                |
| `<msGMLOutput>` of MapServer                     | Is read, as a collection of layers with features       |
| `<ServiceExceptionReport>`                       | Throws the `ServiceExceptionError` of `@gml-ts/parser` |
| `<FeatureInfoResponse>` of ArcGIS Server         | Is read, see [below](#arcgis-server)                   |
| `<FeatureInfoResponse>` of WMTS                  | The GML in it is read                                  |
| Other XML, such as the `text/xml` of QGIS Server | Throws an `UnsupportedFeatureInfoError`                |
| Plain text, HTML or JSON                         | Is not for this package; what is not XML throws        |

## A smaller bundle

The code for all three versions of GML is most of this package. An application can load it
when there is an answer to read, and only that of the version of the answer:

```ts
import { parseFeatureInfo } from "@wms-ts/feature-info/lazy";

const document = await parseFeatureInfo(xml, domParserAdapter);
```

The result and the options are the same, but it is a promise, which is rejected where the
main one throws. These are the sizes of a page that reads feature info, built with Vite,
minified with gzip, and with the adapter and `featuresOf`:

|                          | `@wms-ts/feature-info` | `@wms-ts/feature-info/lazy` |
| ------------------------ | ---------------------- | --------------------------- |
| When the page starts     | 28.0 KB                | 7.4 KB                      |
| After an answer in GML 2 | 28.0 KB                | 12.1 KB                     |
| After one in GML 3.1     | 28.0 KB                | 17.7 KB                     |
| After one in GML 3.2     | 28.0 KB                | 17.5 KB                     |

It takes a bundler that splits code, as Vite does. In a bundle of a single file, or without a
bundler, it saves nothing.

When the application asks for one version only, take the entry point for it, which has no
code for the others:

| Entry point                  | Reads     | For a format such as          |
| ---------------------------- | --------- | ----------------------------- |
| `@wms-ts/feature-info/gml2`  | GML 2.1.2 | `application/vnd.ogc.gml`     |
| `@wms-ts/feature-info/gml31` | GML 3.1.1 | `text/xml; subtype=gml/3.1.1` |
| `@wms-ts/feature-info/gml32` | GML 3.2.1 | `text/xml; subtype=gml/3.2.1` |

Each has the exports of the main one. Import `featuresOf` from the same entry point of
`@gml-ts/parser`, such as `@gml-ts/parser/gml32`.

Ask for a format of that version. An answer in another one is read all the same, and a
geometry that the version does not have then throws an `XmlDataError`, or is kept as XML,
which `onReport` is not told of. Features without a geometry are the same in all three.

## MapServer

MapServer can give its elements other names. Layers and features are told by their
place, so theirs do not matter. For another root element, name it:

```ts
parseFeatureInfo(xml, domParserAdapter, { mapServerRoot: "MyOutput" });
```

The other options are those of `parseGml`, such as `errors: "report"` for geometries that
are not valid. The paths in its reports have a `featureMember` around each layer and
feature, which MapServer does not write.

## ArcGIS Server

ArcGIS Server has several formats of its own. Each field is a property, with its value
as the server writes it, such as `"Null"`:

| Format                                     | Features        | Layer                                                |
| ------------------------------------------ | --------------- | ---------------------------------------------------- |
| `application/vnd.esri.wms_featureinfo_xml` | `<FeatureInfo>` | `parents.at(-1)?.attributes?.layername`              |
| `application/vnd.esri.wms_raw_xml`         | `<FeatureInfo>` | The same. It has geometries, which can be very large |
| `text/xml`, `application/vnd.ogc.wms_xml`  | `<FIELDS>`      | Is not in the answer                                 |

The geometries of the raw format are not GML. They are kept as XML, in a property of the
kind `"xml"`, and `toGeoJson` gives such a feature no `geometry`. The names of fields can
have spaces, as in `Pixel Value`, so not every document can be written again as GML.
