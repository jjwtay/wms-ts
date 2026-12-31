# XSD and WMS library plan

Dec 24, 2026 · @JJ

## Status

Milestones 1 to 5 are done, and the packages are on npm; their changelogs have the versions. Milestone 7, WMS 1.1.1 and 1.1.0, is done, since 0.11.0, and milestone 8, WMS 1.0.0, since 0.12.0. Milestone 6, styling, became a library of its own, [`sld-ts`](https://github.com/jjwtay/sld-ts). The sections up to the milestones are the reasoning from before the first release, so their numbers and versions are of that time.

Plans that go beyond this repository, and the libraries that came from them, are in [ROADMAP.md](ROADMAP.md).

## Recommendation

Build `wms-ts`. Do not start a separate XSD library, because `@xmlez/xsd` and `@xmlez/xsd-codegen` already are one.

- **WMS: yes.** WMS 1.3.0 went through the xmlez generators with no warnings, and the generated parser read all seven sample documents tried. The value beyond the parser is in building requests and reading feature info, where existing libraries are thin.
- **XSD: extend xmlez instead.** The one large missing piece is validating documents against a schema. That is a much bigger job than any library so far, and it already has competition.
- **Scope rule: XSD-defined versions only.** That means WMS 1.3.0. Versions 1.0.0, 1.1.0 and 1.1.1 are defined by DTDs and are out. Milestones 7 and 8 change this: see [Older versions](#older-versions).

## What the existing libraries show

The pattern is proven: generated types, a generated parser, and a thin hand-written layer for what a schema cannot say. WMS fits it, with a small schema and a larger hand-written share.

| Repo                                         | Hand-written lines | Generated lines | Test lines |
| -------------------------------------------- | ------------------ | --------------- | ---------- |
| [xmlez](https://github.com/jjwtay/xmlez)     | 15,703             | 4,161           | 16,697     |
| [kml-ts](https://github.com/jjwtay/kml-ts)   | 6,323              | 38,808          | 6,109      |
| [gml-ts](https://github.com/jjwtay/gml-ts)   | 4,985              | 169,677         | 2,172      |
| [gpx-ts](https://github.com/jjwtay/gpx-ts)   | 3,756              | 10,328          | 2,272      |
| [aixm-ts](https://github.com/jjwtay/aixm-ts) | 1,273              | 445,878         | 1,144      |

The closest model is `gpx-ts`: a small schema, plus useful packages around it. It went from first commit to 0.2.0 in two days.

The cost of another repo is copied tooling. The four format repos share 24 byte-identical files, and 39 more exist in all four but have drifted apart.

## What already exists

The strongest WMS competitors are `ogc-client`, which is actively maintained and the most complete client, and `@alxcube/wms-client`, which is the closest in scope since its version 1.0.0 of December 2026 but has few users. `wms-ts` should not try to be another service client. It should be the typed document and request layer that a client can use.

| Package                                                                                                      | Does well                                                                                                                                         | Gap that `wms-ts` can fill                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [@camptocamp/ogc-client](https://www.npmjs.com/package/@camptocamp/ogc-client) 2.0.2                         | WMS 1.1.0 to 1.3.0, layer tree, time and elevation, GetMap URLs, DescribeLayer                                                                    | No GetFeatureInfo request or reader, no writing of capabilities                                                                                                                   |
| [@alxcube/wms-client](https://www.npmjs.com/package/@alxcube/wms-client) 1.0.0                               | WMS 1.0.0 to 1.3.0 in one model, inherited layer properties, GetMap and GetFeatureInfo URLs with the axis order of the EPSG dataset, typed errors | No reader for feature info, no DescribeLayer or GetLegendGraphic requests, no writing of capabilities                                                                             |
| [@loaders.gl/ogc](https://www.npmjs.com/package/@loaders.gl/ogc) 5.0.11 (`@loaders.gl/wms` before version 5) | Fits deck.gl, handles inherited layer properties, orders the axes of a box from a built-in table of CRSs                                          | Its types mark layer styles as unsupported, and it has no reader for the feature info of MapServer (`msGMLOutput`); it reads the `FIELDS` of ArcGIS and GML with separate loaders |
| [OpenLayers](https://github.com/openlayers/openlayers)                                                       | Capabilities and MapServer/GML feature-info formats                                                                                               | Tied to OpenLayers features                                                                                                                                                       |
| [wms-capabilities](https://www.npmjs.com/package/wms-capabilities) 0.6.0                                     | Small capabilities-to-JSON reader                                                                                                                 | Last published in 2022, reads only                                                                                                                                                |

XSD validation in JavaScript is covered from two sides. [libxml2-wasm](https://www.npmjs.com/package/libxml2-wasm) and [xmllint-wasm](https://www.npmjs.com/package/xmllint-wasm) wrap libxml2. [xml-xsd-engine](https://www.npmjs.com/package/xml-xsd-engine) is a pure TypeScript validator, first published in March 2026. Its claims were not tested for this plan.

## WMS library: `wms-ts`

One repo with the same layout as `gpx-ts`, and four packages for the first release.

| Package                | Job                                                                                                                  | Source                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `@wms-ts/wms130`       | Types for capabilities and service exceptions                                                                        | Generated                        |
| `@wms-ts/parser`       | `parseCapabilities`, `buildCapabilities`, `parseException`, and a layer helper that applies inheritance              | Generated core, hand-written API |
| `@wms-ts/request`      | URLs for GetCapabilities, GetMap and GetFeatureInfo, plus GetLegendGraphic, DescribeLayer and GetStyles. No fetching | Hand-written                     |
| `@wms-ts/feature-info` | Reads GML, MapServer and ArcGIS feature info into features                                                           | Hand-written, on `gml-ts`        |

### Prototype results

- **Coverage:** Seven sample 1.3.0 documents, up to 233 KB, parsed in strict mode and came back unchanged after a build and second parse.
- **Extensions:** Generate from `capabilities_1_3_0.xsd` together with `sld_capabilities.xsd`. The base schema alone drops `sld:GetLegendGraphic` and `sld:DescribeLayer`; with both, only INSPIRE and MapServer vendor elements were left out, and `onReport` named them.
- **Size:** The capabilities parser is 25 KB minified and 5.7 KB gzipped, before the XML adapter.

### What needs design, not generation

- **Axis order:** WMS 1.3.0 uses the CRS’s own axis order, so `EPSG:4326` wants latitude first in `BBOX`. Take boxes as east/north, know the codes of the EPSG dataset, and require an explicit `axisOrder` for a CRS the package does not know. Never guess silently.
- **Layer inheritance:** Child layers inherit CRS, styles, bounding boxes and dimensions by different rules. Keep the parsed document faithful and resolve inheritance in a separate helper.
- **Feature info:** The WMS standard leaves the response format open, so OGC publishes no response schema to generate from. `gml-ts` currently reads a MapServer `msGMLOutput` with three features as a single feature, so that wrapper needs its own reader.
- **Older servers:** A 1.0.0, 1.1.0 or 1.1.1 response gets a clear unsupported-version error, not a generic parse failure.

### Styling packages

These became [`sld-ts`](https://github.com/jjwtay/sld-ts), whose [plan](https://github.com/jjwtay/sld-ts/blob/main/PLAN.md) has what was found and decided since. This was the plan for them here:

Styling comes after the first release, as three packages that cover every remaining OGC schema tied to WMS 1.3.0.

| Package          | Job                                              | Schemas                                                                                         |
| ---------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `@wms-ts/sld110` | Types for SLD 1.1.0                              | `StyledLayerDescriptor`, `GetMap`, `DescribeLayer`, and SE 1.1.0 (`FeatureStyle`, `Symbolizer`) |
| `@wms-ts/sld100` | Types for SLD 1.0.0                              | `StyledLayerDescriptor`                                                                         |
| `@wms-ts/sld`    | Parses and builds styles, and GetMap sent as XML | All of the above                                                                                |

- **Separate from the core:** the SLD 1.1.0 parser is about 3.7 MB of source, because it pulls in GML and Filter. The capabilities parser is about 112 KB. Apps that only need capabilities should not install both.
- **Not split further:** the SLD 1.1.0 files include one another, and styles contain SE elements directly. One package per XSD would repeat the same types.
- **DescribeLayer:** its response is small, but its schema brings in all of SLD. `parseLayerDescriptions` of `@wms-ts/parser` is a small hand-written reader of it, which also reads the document of WMS 1.1.1.
- **Reading works:** with the published xmlez 0.14.0, all 14 OGC example files for SLD 1.0.0, SLD 1.1.0 and SE 1.1.0 parse with nothing dropped.
- **Writing `Categorize` needs hand-written code:** the schema alternates `Threshold` and `Value`, but the generated types hold two separate lists. The builder writes all values and then all thresholds, which is invalid SE. `@wms-ts/sld` must interleave them again. The other 13 examples keep their element order.
- **Vendor options:** GeoServer’s `VendorOption` is not in the OGC schemas, so it is dropped with a report. Decide whether to keep it.
- **Naming:** the generated reader for the SLD GetMap is `parseGetMapElement`, so export a clearer name.
- **Generator setting:** SLD 1.1.0 needs `kindPrefixes` set for `http://www.opengis.net/wfs`, because GML and WFS both define `FeatureCollection`.

### Older versions

Planned on December 25, 2026. `@xmlez/dtd` ([xmlez #77](https://github.com/jjwtay/xmlez/issues/77)) turns a DTD into an XML Schema, so the types and parsers of versions before 1.3.0 can be generated like the others.

| Version | Package                   | Reason                                                                                                                  |
| ------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1.1.1   | `@wms-ts/wms111`          | The version that older servers have                                                                                     |
| 1.1.0   | The same `@wms-ts/wms111` | The DTD of 1.1.1 only adds to that of 1.1.0: three operations, three attributes of `Dimension`, and more than one `SRS` |
| 1.0.0   | `@wms-ts/wms100`, last    | Another format, with elements such as `<PNG/>` for the image formats. Servers use elements that its DTD does not have   |

**Tried** with the converter of `@xmlez/dtd` before its release, on the examples of OGC and the answers of four public servers (ArcGIS, MapServer, and two others):

- All five documents of 1.1.1 and all five of 1.1.0 are read by the parser of 1.1.1 with nothing dropped.
- A document of 1.1.1 from a GeoServer of NOAA, tried later, is read with nothing dropped too. With numbers and booleans in place of text, as below, all eleven come back with equal values after writing, apart from two `ScaleHint` of GeoServer.
- Of the five documents of 1.0.0, four have elements that are dropped with a report. In two, these are image formats.
- The size of reading, minified with gzip and without the adapter: 6.9 KB for 1.3.0 alone, 9.5 KB with 1.1.1, and 12.7 KB with separate parsers for all four versions.

**Tried again** with the released `@xmlez/dtd` 0.18.0, on the examples of OGC and the answers of the demo of MapServer, a sample server of ArcGIS and, for 1.1.1, a GeoServer of NOAA:

- The documents of 1.1.1 and 1.1.0 are read by the parser of 1.1.1 with nothing dropped, and come back equal after writing.
- The parser of 1.1.1 rejects each document of 1.0.0, so 1.0.0 needs types and a parser of its own. With those of its DTD, these are dropped: the formats `SGI`, `BMP`, `PNG8`, `PNG24`, `PNG32` and `XML`, the request `GetStyles`, and `UserDefinedSymbolization`.
- The demo of MapServer gives the same image for a GetMap of 1.1.0, 1.1.1 and 1.3.0. It answers one of 1.0.0 too.

**Design:**

- **A new function finds the version,** `parseAnyCapabilities`. It gives `{ version, capabilities }`, where `version` narrows the type, as `parseKml` of `@kml-ts/parser` does. `parseCapabilities` stays as it is, for 1.3.0 only, so that no user has to change code or gets a larger bundle.
- **The version is checked by hand.** The generated parsers do not check the `version` attribute, although the DTD fixes its value. It is always that of the document, and never that of the request: the GeoServer of NOAA answers a request of 1.0.0 or 1.1.0 with 1.1.1. A document is written back with its own version.
- **Numbers and booleans.** A DTD only has text, so `queryable` would be `"0"` or `"1"`, and `"0"` counts as true in a condition. `scripts/generate/` changes the types in the converted schema, which is never edited by hand. A `true` is written as `1`, since the DTD has no `true`. The `type` of a `MetadataURL` is any text: servers write others than the two of the DTD. `ScaleHint` stays text: GeoServer writes `max="Infinity"`, which is no number in XML Schema, so the whole element would be dropped. The view of a layer makes numbers of it.
- **One view of a layer.** `rootLayerOf`, beside `resolveLayer`, gives the shape of 1.3.0 for all versions, so that code for layers of 1.3.0 takes them too. The parsed documents stay faithful. It covers `SRS` and `CRS`, `LatLonBoundingBox` and `EX_GeographicBoundingBox`, `Extent` and `Dimension`, and `ScaleHint` and the scale denominators. What it has to get right:
  - **`SRS` can be a list.** `<SRS>EPSG:4326 EPSG:3857</SRS>` is the only way in 1.1.0 to have more than one. It is deprecated in 1.1.1, but clients have to read both. The view splits it.
  - **`ScaleHint` is not converted.** By the standard, it is the diagonal of a pixel in meters. The GeoServer of NOAA writes scale denominators in it, which are about 2,500 times as large, and nothing in the document tells which it is. The view gives the numbers as written, apart from the scale denominators of 1.3.0.
  - **Only the geographic box has a known axis order.** The axis order of a `BoundingBox` of 1.3.0 depends on its CRS, and the table is in `@wms-ts/epsg`. The view gives these boxes as written.
  - **Inheritance** is that of table 7 of the [1.1.1 standard](https://cite.ogc.org/te2/about/wms11/1.1.1/site/OGCTestData/wms/1.1.1/spec/wms1.1.1.html). `Style`, `SRS`, `Dimension` and `AuthorityURL` are added to the inherited ones. An `Extent` replaces the inherited one of the same name, and a `BoundingBox` that of the same `SRS`. `LatLonBoundingBox`, `Attribution`, `ScaleHint` and the attributes are inherited unless the layer has its own. The rest is not inherited.
- **`findOperation` takes the older documents too.** Their `HTTP` has a list of `Get` and `Post`, in place of one of each.
- **Requests.** The functions of `@wms-ts/request` have an option `version`, which is 1.3.0 by default. GetMap and GetFeatureInfo of 1.1.1 have `SRS` and `X`/`Y`. A box is always x before y there, so the axis table is not used.
- **1.0.0 has parts of its own.** What turned out when it was built:
  - **What servers add to the DTD** is added to it before it is converted, in `scripts/generate/targets.ts`. A format that is not there is dropped with a report.
  - **The formats of images are media types.** ArcGIS Server lists `<PNG/>`, answers `FORMAT=PNG` with an error, and takes `image/png`. MapServer takes both. So `findOperation` gives `image/png`, and `getMapUrl` writes the format that it is given.
  - **The requests have the names of the standard,** `WMTVER` and `REQUEST=map`, since a server that has only 1.0.0 knows no others. MapServer, ArcGIS Server and the one of Iowa State University take them. The one of BKG does not, and has 1.1.1.
  - **The view of a layer** goes by way of a layer of 1.1.1, which has all that one of 1.0.0 has.
  - **`<WMTException>` is read,** since servers answer requests of 1.0.0 with it.
- **1.3.0 first.** The guides say to ask a server for 1.3.0, and to use 1.1.1 only when it does not have it.
- **The DTDs have no copyright notice,** so they are downloaded and checked against pinned hashes, like the schemas of the W3C.

**Limits:** a document may leave out `xmlns:xlink`, which the DTD supplies. Its links cannot be read then, and `domParserAdapter` rejects the document. All ten documents of 1.1.0 and 1.1.1 that were tried declare it.

### Later candidates

WMTS is also XSD-defined, so it fits the scope rule.

- **WMTS 1.0:** generates today, with two warnings, at about 3 MB of source. It is a separate standard, so it should be its own repo if wanted.

## XSD: extend xmlez

Most of what an `xsd-ts` would do has already shipped in xmlez 0.13.0.

| Capability                                                   | Status                                   |
| ------------------------------------------------------------ | ---------------------------------------- |
| Parse and build XSD 1.0 and 1.1                              | In `@xmlez/xsd`                          |
| Load schema sets with include, import, redefine and override | In `@xmlez/xsd`                          |
| XSD to TypeScript, and TypeScript to XSD                     | In `@xmlez/xsd-codegen` and `@xmlez/xsd` |
| Validate a document against a schema                         | Missing, and documented as out of scope  |
| Compare two schema versions                                  | Missing                                  |

A new repo would either wrap these packages or duplicate them. It would also sit awkwardly beneath xmlez, which needs XSD support to generate everything else.

If you want an XSD project, the better one is a schema comparison tool, as a new xmlez package. It would report what changed between two schema sets, such as AIXM 5.1.1 and 5.2. It builds directly on `loadSchemaSet`, and you would be its first user.

Treat validation as a separate decision. A correct validator needs content-model matching, every facet, identity constraints and, for XSD 1.1, XPath assertions.

## Milestones

Milestones 1 to 4 made the first release, 0.1.0. Milestone 5 made 0.2.0. Reading the feature info of ArcGIS Server made 0.3.0.

1. **Set up the repo.** (Done.) Copy the `gpx-ts` layout, start on xmlez 0.14, vendor the OGC schemas, and wire up generation, CI and docs.
   - Done when `npm run check` passes and `generate:check` is clean with no unexplained warnings.
2. **Parser.** (Done.) Capabilities, exceptions, layer inheritance and the unsupported-version error.
   - Done when capabilities from GeoServer, MapServer, QGIS Server and ArcGIS Server parse, round-trip, and report everything they drop, in Node.js and in a real browser.
   - The QGIS Server document in the tests is written for this repository. No live QGIS Server has been tried.
3. **Requests.** (Done.) All five request builders, including axis order, time and elevation.
   - Done when tests cover `EPSG:4326`, `CRS:84`, `EPSG:3857` and an unknown CRS, and a GetMap URL works against a live server.
4. **Feature info, then release 0.1.0.** (Done.) MapServer GML, GML feature collections, and features that `@gml-ts/geojson` can convert. It uses `gml-ts` 0.4.0, which is on xmlez 0.14.
   - Done when the three-feature MapServer sample gives three features, and all four packages are on npm with docs.
5. **Prove it in an app.** (Done.) Use it for one real map before adding more formats.
   - Done when the API problems found are fixed in 0.2.0.
   - The app is the WMS demo of [MapEZ](https://github.com/jjwtay/MapEZ), used with the MapServer demo, swisstopo and a GeoServer of NOAA. It led to `findOperation`, `featureInfoFormat`, `ServerExceptionError`, positions of pointer events in `getFeatureInfoUrl`, and entry points of `@wms-ts/feature-info` for one version of GML.
6. **Styling.** (Moved.) It is [`sld-ts`](https://github.com/jjwtay/sld-ts), a library of its own since December 27, 2026, because styles are used without WMS too. It takes the place of `@wms-ts/sld110`, `@wms-ts/sld100` and `@wms-ts/sld`.
   - It writes the examples of the OGC back in their original order, including `Categorize`, which was the goal here.
   - GetMap sent as XML was a part of this milestone, and is not one of `sld-ts`. Nothing is planned for it.
7. **WMS 1.1.1 and 1.1.0.** Depends on none of the milestones that are open. The update to xmlez 0.18 comes before it, in a release of its own, so that the size of the bundle can be compared. The parts are released together, so that an old server works from its capabilities to its map:
   1. `@wms-ts/wms111`, and the function of `@wms-ts/parser` that finds the version.
   2. The view of a layer that is the same for all versions.
   3. Requests for 1.1.1 in `@wms-ts/request`.
   - Done when capabilities of 1.1.0 and 1.1.1 from GeoServer, MapServer and ArcGIS Server are read and written back, with a report of everything that is dropped, in Node.js and in a real browser; when a GetMap URL of 1.1.1 works against a live server; and when code that uses `parseCapabilities` has not changed and its bundle has not grown.
   - It also changes the rule "XSD-Defined Versions Only" in `AGENTS.md`, and the sections "Only WMS 1.3.0" of the README and the introduction.
8. **WMS 1.0.0.** After milestone 7, in a release of its own: `@wms-ts/wms100`, reading and writing in `@wms-ts/parser`, the view of a layer, and GetMap. `scripts/generate/` adds the elements that servers use and the DTD does not have.
   - Done when the example of OGC and the answers of MapServer and ArcGIS Server are read and written back with nothing dropped, and a GetMap URL of 1.0.0 works against a live server.

## Risks and open decisions

### Risks

- **Browsers.** `adapter-fast-xml-parser` needs an override to load in browsers ([#29](https://github.com/jjwtay/xmlez/issues/29)). WMS code mostly runs there, so `adapter-domparser` is the documented default, and the tests run with it in a real browser.
- **Dependency drift.** `@aixm-ts/geojson` still asks for `gml-ts` `^0.1.0`, which cannot match the current 0.4.0, so `aixm-ts` needs an update. `@wms-ts/feature-info` takes `@gml-ts/parser` as a peer dependency, so that an application has one copy.
- **Servers without 1.3.0.** The XSD-only rule excludes any service that offers only 1.1.1. That is a deliberate limit, which the README states. Milestone 7 removes it for servers with 1.1.1 or 1.1.0, and milestone 8 for those with 1.0.0.
- **Maintenance load.** This is the fifth library on xmlez. Its contributor rules require sign-off from all five on each issue, and each 0.x minor release needs a follow-up in every library.

### Open decisions

- [x] Does `wms-ts` join the xmlez sign-off group? Yes, since 0.1.0: for issues and for pull requests.
- [ ] Is shared tooling extracted, now that there are five copies? Suggested: yes, starting with the files that are identical.
- [x] Is styling, milestone 6, still wanted? Yes, as a library of its own: `sld-ts`.
- [x] Is WMS 1.0.0 wanted? Yes, as the last step, milestone 8.
- [x] What is the function of milestone 7 that finds the version called? `parseAnyCapabilities`.
- [x] Which app proves the library in milestone 5? The WMS demo of MapEZ.
- [x] Is the npm scope `@wms-ts` free? Yes, and the packages are published in it.
