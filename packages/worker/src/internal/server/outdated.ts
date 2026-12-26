import type { BoundingBox } from "@wms-ts/request";

import type { CachedImage } from "../../cache-types.js";
import type { OutdatedArea } from "../../types.js";

/** What an image shows, whether it is finished or not. */
export type Shown = Pick<CachedImage, "layers" | "crs" | "bbox">;

function overlap(a: BoundingBox, b: BoundingBox): boolean {
  return a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
}

/**
 * Whether an image is not right any more. When that cannot be known, it is taken as such: for
 * an area in another CRS, and for the default style, which can be the one that has changed.
 *
 * @param names - The layer of `area`, and those inside of it.
 */
export function isOutdated(
  { layers, crs, bbox }: Shown,
  area: OutdatedArea,
  names: ReadonlySet<string>,
): boolean {
  return (
    layers.some(
      ({ layer, style }) =>
        names.has(layer) &&
        (area.style === undefined || style === undefined || style === area.style),
    ) &&
    (area.bbox === undefined ||
      (area.crs !== undefined && area.crs !== crs) ||
      overlap(area.bbox, bbox))
  );
}
