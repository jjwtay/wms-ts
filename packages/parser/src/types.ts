/** Shared public types of @wms-ts/parser. */
import type { WMTMSCapabilities as OldestCapabilities } from "@wms-ts/wms100";
import type { WMTMSCapabilities } from "@wms-ts/wms111";
import type { Layer, WMSCapabilities } from "@wms-ts/wms130";
import type { XmlReadReport } from "@xmlez/adapter";

/**
 * Capabilities of any version that can be read; see {@link parseAnyCapabilities}. Compare
 * `version` to get the types of that version.
 */
export type AnyCapabilities =
  | {
      /** The version that the document says it has. */
      readonly version: "1.3.0";
      /** The `<WMS_Capabilities>` root element. */
      readonly capabilities: WMSCapabilities;
    }
  | {
      /** The version that the document says it has. */
      readonly version: "1.1.0" | "1.1.1";
      /** The `<WMT_MS_Capabilities>` root element. */
      readonly capabilities: WMTMSCapabilities;
    }
  | {
      /** The version that the document says it has. */
      readonly version: "1.0.0";
      /** The `<WMT_MS_Capabilities>` root element, which has another form in this version. */
      readonly capabilities: OldestCapabilities;
    };

/**
 * The scales at which a layer of WMS 1.1.1, 1.1.0 or 1.0.0 is of use, as the server writes them.
 *
 * By the standard, these are the diagonal of a pixel of the map in meters. Some servers
 * write scale denominators, which are about 2,500 times as large, and the document does
 * not say which it has.
 */
export interface ScaleHint {
  /** The smallest value. It is not there when the server has no number for it. */
  readonly min?: number;
  /** The largest value, which can be `Infinity`. */
  readonly max?: number;
}

/**
 * A layer of any version, in the form that `@wms-ts/wms130` has for one of 1.3.0; see
 * {@link rootLayerOf}. It can be used wherever a layer of 1.3.0 can.
 */
export interface AnyLayer extends Omit<Layer, "Layer"> {
  /**
   * Only for the versions before 1.3.0, which have no `MinScaleDenominator` and
   * `MaxScaleDenominator`.
   */
  readonly ScaleHint?: ScaleHint;
  /** The layers in this one. */
  readonly Layer?: readonly AnyLayer[];
}

/** The options of {@link parseCapabilities}, {@link parseAnyCapabilities}, {@link parseException} and {@link parseLayerDescriptions}. */
export interface ParseOptions {
  /**
   * What happens with content that does not fit the types. `"report"` leaves it
   * out, tells `onReport` and reads on. `"throw"` throws an `XmlDataError` at the
   * first error, and the whole document is lost.
   *
   * With `"report"`:
   *
   * - A value that cannot be read is left out, and so is an object without
   *   something that it needs. A `<Layer>` without a `<Title>` is left out with
   *   all the layers in it.
   * - Where WMS allows one element and there are more, the first that can be
   *   read is kept.
   * - A number or boolean without a value, such as `<MaxWidth/>`, is read as if
   *   it were not there.
   *
   * With either, an element that WMS does not have is left out, and a document
   * that is not XML, or lacks something that its root element needs, throws.
   *
   * @defaultValue `"report"`
   */
  readonly errors?: "report" | "throw";
  /**
   * Is called for all that the document has and the result does not, such as the
   * elements that INSPIRE, MapServer and others add, or a value that cannot be
   * read. It does not change what is read, and an error that it throws stops the
   * parsing. The reports are not in the order of the document.
   *
   * @defaultValue None: such content is left out without a sign.
   */
  readonly onReport?: (report: XmlReadReport) => void;
}

/**
 * A request that a WMS can have. `GetLegendGraphic` and `DescribeLayer` are of SLD. `GetStyles`
 * was in an older version of it, and MapServer, ArcGIS Server and QGIS Server have it.
 */
export type OperationName =
  | "GetCapabilities"
  | "GetMap"
  | "GetFeatureInfo"
  | "GetLegendGraphic"
  | "DescribeLayer"
  | "GetStyles";

/** Where a server takes a request; see {@link findOperation}. */
export interface Operation {
  /** The URL for `GET`, to which the parameters are added. */
  readonly url: string;
  /** The formats that the server answers with, in its order. */
  readonly formats: readonly string[];
}

/** The first and the last time of a dimension; see {@link timeRangeOf}. */
export interface TimeRange {
  /** The first time. */
  readonly start: Date;
  /** The last time. */
  readonly end: Date;
}

/** Times from `start` up to and including `end`; see {@link timesOf}. */
export interface TimeInterval {
  /** The first time. */
  readonly start: Date;
  /** The last time. */
  readonly end: Date;
  /** The time between two of them, as written: `P1D`, `PT5M`. A server can leave it out. */
  readonly period?: string;
}

/** A time or an interval, with the text of the server; see {@link listedTimesOf}. */
export interface ListedTime {
  /** The text as written, without white space around it: `2004`, `19181231`, `1952/2026/P1Y`. */
  readonly text: string;
  /** What the text says: a `Date` for one time, and an interval for others. */
  readonly time: Date | TimeInterval;
}

/** Numbers from `start` up to and including `end`; see {@link valuesOf}. */
export interface ValueInterval {
  /** The first value. */
  readonly start: number;
  /** The last value. */
  readonly end: number;
  /**
   * The distance between two of them. With 0, the server takes any value from `start` to
   * `end`. A server can leave it out.
   */
  readonly resolution?: number;
}

/** Where the data of a layer is; see {@link parseLayerDescriptions}. */
export interface LayerDescription {
  /** The name of the layer. Only the answer of WMS 1.1.1 has it, which GeoServer gives. */
  readonly name?: string;
  /** The kind of the service: `"wfs"` for features, `"wcs"` for coverages. */
  readonly service?: "wfs" | "wcs";
  /** The URL of the service. A server that has none for its data leaves it out. */
  readonly url?: string;
  /**
   * The names of the feature types or coverages, as written: `"topp:states"`. There are
   * none for a layer without data of its own.
   */
  readonly typeNames: readonly string[];
}
