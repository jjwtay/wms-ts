import type { GetMapOptions } from "../types.js";
import { axisOrderOf } from "./axis-order.js";
import { notEmpty, whole } from "./checks.js";
import { dimensionQuery } from "./dimensions.js";
import { UnknownAxisOrderError } from "./unknown-axis-order.js";
import { encoded, list, optional, type Query } from "./url.js";

/** The `BBOX`, in the axis order of the coordinate reference system. */
function bboxText({ bbox, crs, axisOrder = axisOrderOf(crs) }: GetMapOptions): string {
  const [west, south, east, north] = bbox;
  if (!bbox.every(Number.isFinite) || west >= east || south >= north) {
    throw new RangeError(
      `bbox has to be [west, south, east, north] with west < east and south < north, got [${bbox.join(", ")}]`,
    );
  }
  if (axisOrder === undefined) {
    throw new UnknownAxisOrderError(crs);
  }
  return list(axisOrder === "east-north" ? bbox : [south, west, north, east]);
}

function stylesText({ layers, styles = layers.map(() => "") }: GetMapOptions): string {
  if (styles.length !== layers.length) {
    throw new RangeError(
      `styles has to have an item for each of the ${layers.length} layers, got ${styles.length}`,
    );
  }
  return list(styles);
}

/** A color as WMS has it: `0xRRGGBB`. */
function colorText(color: string): string {
  const digits = /^(?:#|0x)([0-9a-f]{6})$/i.exec(color)?.[1];
  if (digits === undefined) {
    throw new RangeError(`bgcolor has to be #RRGGBB or 0xRRGGBB, got "${color}"`);
  }
  return `0x${digits}`;
}

/** The parameters of a map, which GetMap and GetFeatureInfo have both. */
export function mapQuery(options: GetMapOptions): Query {
  const { layers, crs, width, height, format, transparent, bgcolor, exceptions } = options;
  return {
    LAYERS: list(notEmpty("layers", layers)),
    STYLES: stylesText(options),
    CRS: encoded(crs),
    BBOX: bboxText(options),
    WIDTH: encoded(whole("width", width, 1)),
    HEIGHT: encoded(whole("height", height, 1)),
    FORMAT: encoded(format),
    TRANSPARENT: transparent === undefined ? undefined : transparent ? "TRUE" : "FALSE",
    BGCOLOR: bgcolor === undefined ? undefined : colorText(bgcolor),
    EXCEPTIONS: optional(exceptions),
    ...dimensionQuery(options),
  };
}
