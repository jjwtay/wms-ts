import { describe, expectTypeOf, it } from "vitest";

import type {
  DescribeLayer,
  EsriGetStyles,
  GetLegendGraphic,
  Layer,
  MapServerGetStyles,
  QgisGetStyles,
  Request,
  ServiceExceptionReport,
  ServiceExceptionType,
  WMSCapabilities,
} from "../src/index.js";

describe("@wms-ts/wms130", () => {
  it("types the root elements of capabilities and of service exceptions", () => {
    expectTypeOf<WMSCapabilities["kind"]>().toEqualTypeOf<"WMS_Capabilities">();
    expectTypeOf<ServiceExceptionReport["kind"]>().toEqualTypeOf<"ServiceExceptionReport">();
    expectTypeOf<ServiceExceptionReport["ServiceException"]>().toEqualTypeOf<
      readonly ServiceExceptionType[] | undefined
    >();
  });

  it("nests layers in layers", () => {
    expectTypeOf<WMSCapabilities["Capability"]["Layer"]>().toEqualTypeOf<Layer | undefined>();
    expectTypeOf<Layer["Layer"]>().toEqualTypeOf<readonly Layer[] | undefined>();
  });

  it("has the operations that SLD and servers add, which the schema of WMS alone does not", () => {
    expectTypeOf<Request["_ExtendedOperation"]>().toEqualTypeOf<
      | readonly (
          | DescribeLayer
          | GetLegendGraphic
          | MapServerGetStyles
          | EsriGetStyles
          | QgisGetStyles
        )[]
      | undefined
    >();
    expectTypeOf<MapServerGetStyles["kind"]>().toEqualTypeOf<"ms:GetStyles">();
    expectTypeOf<EsriGetStyles["kind"]>().toEqualTypeOf<"esri_wms:GetStyles">();
    expectTypeOf<QgisGetStyles["kind"]>().toEqualTypeOf<"qgs:GetStyles">();
  });

  it("accepts a layer written as an object", () => {
    const layer: Layer = {
      kind: "Layer",
      Title: "World",
      CRS: ["EPSG:4326"],
      Layer: [{ kind: "Layer", Name: "roads", Title: "Roads", queryable: true }],
    };
    expectTypeOf(layer).toEqualTypeOf<Layer>();
  });
});
