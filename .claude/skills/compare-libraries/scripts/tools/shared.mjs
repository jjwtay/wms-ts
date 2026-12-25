/** What the functions of several libraries have in common. */

export const flatten = (layers, childrenOf) =>
  (layers ?? []).flatMap((layer) => [layer, ...flatten(childrenOf(layer), childrenOf)]);
export const legendsOf = (entries) =>
  Object.fromEntries((entries ?? []).filter(([, href]) => href !== undefined));
export const isTime = ({ name }) => name.toLowerCase() === "time";
export const intervalOf = (values) =>
  values?.begin && [values.begin, values.end].map((date) => date.getTime());
export const timeOf = (value) => (value === undefined ? undefined : Date.parse(value));
/** Whether the caller of a library that writes a box as it is has to give latitude or north first. */
export const isNorthFirst = (crs) =>
  [
    "EPSG:4326",
    "EPSG:4258",
    "EPSG:3035",
    "EPSG:31467",
    "EPSG:2443",
    "urn:ogc:def:crs:EPSG::4326",
  ].includes(crs);

/** A feature of GeoJSON, without the boxes and names that some libraries add to its properties. */
export function rowOf({ properties, geometry }) {
  const text = Object.fromEntries(
    Object.entries(properties ?? {})
      .filter(([name, value]) => /^[A-Z]/.test(name) && typeof value !== "object")
      .map(([name, value]) => [name, String(value)]),
  );
  if (!geometry) {
    return { text };
  }
  // OpenLayers gives a height of 0 to what has none, which does no harm.
  const isFlat = geometry.type === "Point" && geometry.coordinates[2] === 0;
  const coordinates = isFlat ? geometry.coordinates.slice(0, 2) : geometry.coordinates;
  return { text, geometry: { type: geometry.type, coordinates } };
}

/** From the object of OpenLayers, which `wms-capabilities` has as well. */
export function fromOpenLayers({ Capability }) {
  const { Request, Layer } = Capability;
  const url = (name) => Request?.[name]?.DCPType?.[0]?.HTTP?.Get?.OnlineResource;
  return {
    layers: flatten([Layer].flat().filter(Boolean), (layer) => layer.Layer).map((layer) => ({
      name: layer.Name,
      title: layer.Title,
      crs: layer.CRS ?? layer.SRS,
      styles: layer.Style?.map(({ Name }) => Name),
      legends: legendsOf(
        layer.Style?.map(({ Name, LegendURL }) => [Name, LegendURL?.[0]?.OnlineResource]),
      ),
      // WMS 1.1.1 has its own elements, and the two libraries another form for the box.
      geographic:
        layer.EX_GeographicBoundingBox ??
        layer.LatLonBoundingBox?.extent ??
        layer.LatLonBoundingBox,
      boxes: Object.fromEntries(
        (layer.BoundingBox ?? []).map(({ crs, srs, extent }) => [crs ?? srs, extent]),
      ),
      time: timeOf(layer.Dimension?.find(isTime)?.default ?? layer.Extent?.default),
      queryable: layer.queryable,
      maxScale: layer.MaxScaleDenominator,
    })),
    urls: { GetMap: url("GetMap"), GetLegendGraphic: url("GetLegendGraphic") },
    infoFormats: Request?.GetFeatureInfo?.Format,
  };
}
