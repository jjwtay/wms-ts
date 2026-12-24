import { createRequire } from "node:module";

import { flatten, legendsOf, isTime, timeOf } from "./shared.mjs";

const require = createRequire(import.meta.url);
const hrefOf = (resource) => resource?.href;

export async function loadJsonix() {
  const { Jsonix } = require("jsonix");
  const schemas = require("ogc-schemas");
  const { WMS_1_3_0: WMS, WMS_1_3_0_Exceptions: Exceptions } = schemas;
  const { XLink_1_0: XLink } = require("w3c-schemas");
  // Without the mappings of SLD, and what those need, it throws at sld:GetLegendGraphic.
  const styling = ["SLD_1_1_0", "SE_1_1_0", "Filter_1_1_0", "GML_3_1_1", "OWS_1_0_0"];
  const media = ["SMIL_2_0", "SMIL_2_0_Language"];
  const more = [...styling, ...media].map((name) => schemas[name]).filter(Boolean);
  const context = new Jsonix.Context([XLink, WMS, ...more], {
    namespacePrefixes: {
      "http://www.opengis.net/wms": "",
      "http://www.opengis.net/sld": "sld",
      "http://www.w3.org/1999/xlink": "xlink",
    },
  });
  const exceptions = new Jsonix.Context([Exceptions]);
  const read = (xml) => context.createUnmarshaller().unmarshalString(xml);
  return {
    capabilities(xml) {
      const { request, layer } = read(xml).value.capability;
      return {
        // It lets nothing inherit.
        layers: flatten(layer && [layer], (one) => one.layer).map((one) => {
          const box = one.exGeographicBoundingBox;
          return {
            name: one.name,
            title: one.title,
            crs: one.crs,
            styles: one.style?.map(({ name }) => name),
            legends: legendsOf(
              one.style?.map(({ name, legendURL }) => [
                name,
                hrefOf(legendURL?.[0]?.onlineResource),
              ]),
            ),
            geographic: box && [
              box.westBoundLongitude,
              box.southBoundLatitude,
              box.eastBoundLongitude,
              box.northBoundLatitude,
            ],
            boxes: Object.fromEntries(
              (one.boundingBox ?? []).map(({ crs, minx, miny, maxx, maxy }) => [
                crs,
                [minx, miny, maxx, maxy],
              ]),
            ),
            time: timeOf(one.dimension?.find(isTime)?.["_default"]),
            queryable: one.queryable,
            maxScale: one.maxScaleDenominator,
          };
        }),
        urls: {
          GetMap: hrefOf(request.getMap?.dcpType?.[0]?.http?.get?.onlineResource),
          GetLegendGraphic: hrefOf(
            request.extendedOperation?.find(({ name }) => name.localPart === "GetLegendGraphic")
              ?.value.dcpType?.[0]?.http?.get?.onlineResource,
          ),
        },
        infoFormats: request.getFeatureInfo?.format,
      };
    },
    description(xml) {
      const [{ owsType, onlineResource }] = read(xml).value.layerDescription;
      return { type: owsType, url: hrefOf(onlineResource) };
    },
    exception: (xml) => JSON.stringify(exceptions.createUnmarshaller().unmarshalString(xml).value),
    rewrite: (xml) => context.createMarshaller().marshalString(read(xml)),
  };
}
