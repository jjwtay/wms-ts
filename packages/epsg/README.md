# @wms-ts/epsg

What a map client has to know of a coordinate reference system before it can write a request or
read a tile grid: the order of its axes, the size of its unit, and its short name. It knows the
systems for maps of the EPSG dataset, and has no dependencies.

```sh
npm install @wms-ts/epsg
```

```ts
import { axisOrderOf, crsNameOf, metersPerUnitOf } from "@wms-ts/epsg";

axisOrderOf("EPSG:4326"); // "north-east": latitude first
metersPerUnitOf("EPSG:2263"); // 0.3048006...: US survey feet
crsNameOf("urn:ogc:def:crs:EPSG:6.18:3:3857"); // "EPSG:3857"
```

It does not convert coordinates. [proj4js](https://github.com/proj4js/proj4js) does that.

## Names

Every function takes the short name, the URN and the URL of a system, however a server writes
them. `crsNameOf` gives the short name, to compare two systems. The codes 900913 and 102100 of
Google and Esri are `EPSG:3857`. A name that has no shorter form is given back as it is.

In a request, write the name that the capabilities have: servers can refuse another one.

## Axis order

`axisOrderOf` gives `"east-north"` or `"north-east"` for the systems of the WMS standard and
the projected and geographic 2D systems of the EPSG dataset: 7,896 codes. For another it
gives `undefined`, since the wrong order shows another place. That is so for the systems of others,
such as Esri, for codes that are newer than this package, and for a few of EPSG where the order is
not clear: those with an axis to the south or west, such as `EPSG:2065`, and polar ones with
the northing first, such as `EPSG:32661`.

[`@wms-ts/request`](../request) uses it for the `BBOX` of WMS 1.3.0, and exports it too. For a
system that is not known it throws the `UnknownAxisOrderError` of this package. Other packages
that write requests can throw the same one, so that one `instanceof` finds the errors of all.

## Units

`metersPerUnitOf` gives the meters in a unit of 7,939 codes of EPSG, and of `CRS:84`, `CRS:83`
and `CRS:27`. About a quarter of the projected systems are not in meters, but in feet for the
most part. It gives `undefined` for a system that is not known.

It turns the scale denominators of WMTS and OGC API – Tiles into resolutions, in
units of the system for each pixel:

```ts
const metersPerUnit = metersPerUnitOf(crs);
if (metersPerUnit === undefined) {
  throw new Error(`The unit of ${crs} is not known`);
}
const resolution = (scaleDenominator * 0.00028) / metersPerUnit;
```

A degree is 111,319.49 meters for every geographic system: one of the equator, with the radius of
WGS 84. That is how these standards define a scale.

## Where it is from

Both tables are derived from version 13.108 of the [EPSG dataset](https://epsg.org) of the
IOGP, as [PROJ](https://proj.org) 9.9.1 has it. They take about 3 kB when compressed, and
bundlers leave out the one that is not used.
