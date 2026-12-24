import type { DimensionInterval, DimensionValue, GetMapOptions } from "../types.js";
import { notEmpty } from "./checks.js";
import { list, type Query } from "./url.js";

type Values = DimensionValue | readonly DimensionValue[];

function isList(values: Values): values is readonly DimensionValue[] {
  return Array.isArray(values);
}

function isInterval(value: DimensionValue): value is DimensionInterval {
  return typeof value === "object" && !(value instanceof Date);
}

function scalarText(value: string | number | Date): string {
  if (!(value instanceof Date)) {
    return String(value);
  }
  if (Number.isNaN(value.getTime())) {
    throw new RangeError("A time is a Date that is not valid");
  }
  // Without milliseconds of zero, since some servers compare times as text.
  return value.toISOString().replace(".000Z", "Z");
}

function valueText(value: DimensionValue): string {
  return isInterval(value)
    ? `${scalarText(value.start)}/${scalarText(value.end)}`
    : scalarText(value);
}

function dimensionText(name: string, values: Values): string {
  return list(notEmpty(name, isList(values) ? values : [values]).map(valueText));
}

/** The name of the parameter for a dimension: time and elevation have no prefix. */
function parameterName(dimension: string): string {
  const name = dimension.toUpperCase();
  return name === "TIME" || name === "ELEVATION" ? name : `DIM_${encodeURIComponent(name)}`;
}

/** The parameters for the time, the elevation and other dimensions. */
export function dimensionQuery({ time, elevation, dimensions }: GetMapOptions): Query {
  const all = {
    ...dimensions,
    ...(time === undefined ? {} : { time }),
    ...(elevation === undefined ? {} : { elevation }),
  };
  return Object.fromEntries(
    Object.entries(all).map(([dimension, values]) => {
      const name = parameterName(dimension);
      return [name, dimensionText(name, values)];
    }),
  );
}
