# @wms-ts/request

Builds the URLs of WMS requests, of version 1.3.0 and also of 1.1.1, 1.1.0 and 1.0.0. It does not fetch, and depends only on [`@wms-ts/epsg`](../epsg).

```sh
npm install @wms-ts/request
```

```ts
import { getMapUrl } from "@wms-ts/request";

const url = getMapUrl("https://example.com/wms", {
  layers: ["roads"],
  crs: "EPSG:4326",
  bbox: [-10, 40, 5, 50], // west, south, east, north
  width: 600,
  height: 400,
  format: "image/png",
  transparent: true,
});
```

| Function              | Asks for                                              |
| --------------------- | ----------------------------------------------------- |
| `getCapabilitiesUrl`  | What the server offers                                |
| `getMapUrl`           | A map                                                 |
| `getFeatureInfoUrl`   | What is at a pixel of a map                           |
| `getLegendGraphicUrl` | The legend of a layer, where the server has SLD       |
| `describeLayerUrl`    | The feature types of layers, where the server has SLD |
| `getStylesUrl`        | The styles of layers, as SLD                          |

The answer to `describeLayerUrl` is read by `parseLayerDescriptions` of
[`@wms-ts/parser`](../parser).

## The styles of layers

```ts
getStylesUrl(base, { layers: ["roads", "rivers"] });
```

The answer is a document of SLD, which `parseSld` of
[`@sld-ts/parser`](https://github.com/jjwtay/sld-ts) reads.

- **Which version of SLD** it is, the server decides. MapServer gives 1.1.0 for a request of
  WMS 1.3.0 and 1.0.0 for an older one, QGIS Server always 1.1.0, and ArcGIS Server always
  1.0.0. No parameter that we tried changes it.
- **GeoServer** has the operation only in WMS 1.1.1, and lists it only in the capabilities of
  that version. Ask for those, and pass `version: "1.1.1"` here too.

## The base URL

Take the URL of the operation from the capabilities, with `findOperation` of
[`@wms-ts/parser`](../parser). What is in its
query is kept, unless the request has the same parameter.

Parameters that WMS does not have go in `params`. One with the name of a parameter
of the request replaces it.

## Axis order

WMS 1.3.0 wants a box in the axis order of the coordinate reference system:
latitude first for `EPSG:4326`, longitude first for `CRS:84`. Always give the box as
`[west, south, east, north]`: it is written in the right order.

`axisOrderOf(crs)`, of [`@wms-ts/epsg`](../epsg), knows the systems of the WMS standard and the projected and
geographic 2D systems of the EPSG dataset: 7,896 codes. It also takes the names of OGC
for them, such as `urn:ogc:def:crs:EPSG::4326`. For another, `getMapUrl` throws
an `UnknownAxisOrderError`, since a server that gets the wrong order draws another
place. That is so for the systems of others, such as Esri, for codes that are newer than
this package, and for a few of EPSG where the order is not clear: those with an axis to
the south or west, such as `EPSG:2065`, and polar ones with the northing first, such as
`EPSG:32661`. Say which it is:

```ts
getMapUrl(base, { ...map, crs: "ESRI:54030", axisOrder: "east-north" });
```

`axisOrder` also helps with a server that has the order wrong for a system that is
known. Polar systems, such as `EPSG:3031`, have x first: give the box as
`[minx, miny, maxx, maxy]`.

A box over the antimeridian, whose west is not less than its east, throws a
`RangeError`. Ask for two maps.

Give the `crs` just as the capabilities list it, since it is written as it is. Servers that
list `EPSG:4326`, such as MapServer and ArcGIS Server, refuse `urn:ogc:def:crs:EPSG::4326`.

## Time, elevation and other dimensions

```ts
getMapUrl(base, { ...map, time: new Date() });
getMapUrl(base, { ...map, time: { start: "2024-01-01", end: "2024-02-01" } });
getMapUrl(base, { ...map, elevation: [0, 100], dimensions: { wavelength: 4000 } });
```

A `Date` is written in UTC, to the second or the millisecond. Many servers want a
value just as the `Dimension` of the layer has it, so pass that text when there is
one: `listedTimesOf` of [`@wms-ts/parser`](../parser#the-time-of-a-map) gives it for each
time. Without a value, the server takes its default.

## What is at a pixel

`getFeatureInfoUrl` takes the options of the map that is shown, with the pixel:

```ts
getFeatureInfoUrl(base, { ...map, infoFormat: "application/vnd.ogc.gml", i: 120, j: 80 });
```

The position can be that of a pointer event, which can be between two pixels: it is
rounded down. `featureInfoFormat` of [`@wms-ts/feature-info`](../feature-info) picks an
`infoFormat` from those of the server.

## Older versions

Every request is of 1.3.0, unless it has another `version`. Use one only for a server that
does not have 1.3.0. The other options stay the same:

```ts
getMapUrl(base, { ...map, version: "1.1.1" }); // SRS=EPSG:4326&BBOX=-10,40,5,50
```

`version` can be the one that `parseAnyCapabilities` of [`@wms-ts/parser`](../parser) gives.
The older versions have:

- `SRS`, and not `CRS`. Take a code that the capabilities have: `CRS:84` is only of 1.3.0.
- A box with x before y for every system, so `axisOrder` is not needed or used.
- `X` and `Y` for the pixel of `getFeatureInfoUrl`, from the same `i` and `j`.
- Other names for `XML`, `INIMAGE` and `BLANK` as `exceptions`, which are written for you.

Version 1.0.0 also has other names for the requests: `WMTVER=1.0.0&REQUEST=map`. Use it only
for a server that has nothing newer, since some that list it do not know those names. Take
the `format` from `findOperation`, which gives `image/png` for the `<PNG/>` of the
capabilities: ArcGIS Server refuses `PNG`. This version has no GetLegendGraphic or
DescribeLayer. ArcGIS Server adds GetStyles to it, under that name.
