/** Shared public types of @wms-ts/request. */
import type { AxisOrder } from "@wms-ts/epsg";

/**
 * A box as `[west, south, east, north]`, in the units of the coordinate reference
 * system. It has this order for every one of them, whatever the order of its axes.
 */
export type BoundingBox = readonly [west: number, south: number, east: number, north: number];

/** All values of a dimension from `start` up to and including `end`. */
export interface DimensionInterval {
  readonly start: string | number | Date;
  readonly end: string | number | Date;
}

/** A value of a dimension, such as a time or an elevation. A `Date` is written in UTC. */
export type DimensionValue = string | number | Date | DimensionInterval;

/** The URL of a server or an operation: a string, or a `URL` object. It can be relative. */
export type BaseUrl = string | { readonly href: string };

/** A version of WMS that a request can have: those that `@wms-ts/parser` reads. */
export type WmsVersion = "1.0.0" | "1.1.0" | "1.1.1" | "1.3.0";

/** What every request can have. */
export interface RequestOptions {
  /**
   * The version of WMS. Ask for an older one only when the server does not have 1.3.0:
   * pass the `version` that `parseAnyCapabilities` of `@wms-ts/parser` gives. The other
   * options are the same for every version.
   *
   * @defaultValue `"1.3.0"`
   */
  readonly version?: WmsVersion;
  /**
   * Parameters that WMS does not have, such as `map` or `CQL_FILTER`. One with
   * the name of a parameter of the request, whatever its case, is written in its
   * place.
   *
   * @defaultValue `{}`
   */
  readonly params?: Readonly<Record<string, string | number | boolean>>;
}

/** The options of {@link getCapabilitiesUrl}. */
export interface GetCapabilitiesOptions extends RequestOptions {
  /**
   * The format of the capabilities.
   *
   * @defaultValue None: the server gives `text/xml`.
   */
  readonly format?: string;
  /**
   * The `updateSequence` of the capabilities that you have. A server that has no
   * newer ones answers with an exception, with the code `CurrentUpdateSequence`.
   *
   * @defaultValue None: the server gives its capabilities.
   */
  readonly updateSequence?: string;
}

/** The options of {@link getMapUrl}. */
export interface GetMapOptions extends RequestOptions {
  /** The `Name` of each layer. The first is drawn at the bottom. */
  readonly layers: readonly string[];
  /**
   * The `Name` of a style for each layer, or `""` for its default style.
   *
   * @defaultValue The default style of each layer.
   */
  readonly styles?: readonly string[];
  /**
   * The coordinate reference system, just as the capabilities have it: `EPSG:3857`. Servers
   * that list this name can refuse another one for the same system, such as its URN.
   */
  readonly crs: string;
  /** The box to draw, as `[west, south, east, north]` for every `crs`. */
  readonly bbox: BoundingBox;
  /**
   * The order of the axes of `crs`, in which `bbox` is written. The versions
   * before 1.3.0 have x first for every `crs`, and do not use it.
   *
   * @defaultValue That of {@link axisOrderOf}. When it does not know `crs`, an
   * {@link UnknownAxisOrderError} is thrown.
   */
  readonly axisOrder?: AxisOrder;
  /** The width of the map, in pixels. */
  readonly width: number;
  /** The height of the map, in pixels. */
  readonly height: number;
  /** The format of the map, such as `image/png`. */
  readonly format: string;
  /**
   * Whether the background is transparent, in a format that can be.
   *
   * @defaultValue None: the server takes it as `false`.
   */
  readonly transparent?: boolean;
  /**
   * The color of the background, as `#RRGGBB` or `0xRRGGBB`.
   *
   * @defaultValue None: the server takes white.
   */
  readonly bgcolor?: string;
  /**
   * How the server reports an exception: `XML`, `INIMAGE`, `BLANK`, or another
   * format that its capabilities list. These three are written with the names that they
   * have in the version of the request.
   *
   * @defaultValue None: the server takes `XML`.
   */
  readonly exceptions?: string;
  /**
   * The time or times to draw. A string is written as it is: `2020-01-01`,
   * `current` or `2020-01-01/2020-02-01`.
   *
   * @defaultValue None: the server takes the default of each layer.
   */
  readonly time?: DimensionValue | readonly DimensionValue[];
  /**
   * The elevation or elevations to draw.
   *
   * @defaultValue None: the server takes the default of each layer.
   */
  readonly elevation?: DimensionValue | readonly DimensionValue[];
  /**
   * The values of other dimensions, by the `name` that the layer has for them.
   * Each is written with the prefix `DIM_`, apart from `time` and `elevation`.
   *
   * @defaultValue `{}`: the server takes the default of each layer.
   */
  readonly dimensions?: Readonly<Record<string, DimensionValue | readonly DimensionValue[]>>;
}

/** The options of {@link getFeatureInfoUrl}: those of the map, and what to ask about it. */
export interface GetFeatureInfoOptions extends GetMapOptions {
  /**
   * The layers to ask about.
   *
   * @defaultValue All the `layers` of the map.
   */
  readonly queryLayers?: readonly string[];
  /** The format of the answer, such as `application/vnd.ogc.gml`. */
  readonly infoFormat: string;
  /**
   * The column of the pixel to ask about, from 0 at the left. A position between
   * two, as pointer events have, is rounded down.
   */
  readonly i: number;
  /** The row of the pixel to ask about, from 0 at the top. It is rounded down as well. */
  readonly j: number;
  /**
   * How many features to give at most, for each layer.
   *
   * @defaultValue None: the server gives 1.
   */
  readonly featureCount?: number;
}

/** The options of {@link getLegendGraphicUrl}. */
export interface GetLegendGraphicOptions extends RequestOptions {
  /** The `Name` of the layer. */
  readonly layer: string;
  /** The format of the picture, such as `image/png`. */
  readonly format: string;
  /**
   * The `Name` of a style of the layer.
   *
   * @defaultValue None: the server takes the default style.
   */
  readonly style?: string;
  /**
   * The name of the rule of the style to draw.
   *
   * @defaultValue None: the server draws all rules.
   */
  readonly rule?: string;
  /**
   * The scale denominator of the map: rules that do not apply at it are left out.
   *
   * @defaultValue None: rules for every scale are drawn.
   */
  readonly scale?: number;
  /**
   * The width in pixels, which servers take as a hint.
   *
   * @defaultValue None: the server chooses.
   */
  readonly width?: number;
  /**
   * The height in pixels, which servers take as a hint.
   *
   * @defaultValue None: the server chooses.
   */
  readonly height?: number;
  /**
   * How the server reports an exception.
   *
   * @defaultValue None: the server takes `XML`.
   */
  readonly exceptions?: string;
}

/** The options of {@link describeLayerUrl}. */
export interface DescribeLayerOptions extends RequestOptions {
  /** The `Name` of each layer to describe. */
  readonly layers: readonly string[];
}

/** The options of {@link getStylesUrl}. */
export interface GetStylesOptions extends RequestOptions {
  /** The `Name` of each layer whose styles are asked for. */
  readonly layers: readonly string[];
}
