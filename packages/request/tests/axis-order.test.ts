import * as epsg from "@wms-ts/epsg";
import { expect, expectTypeOf, it } from "vitest";

import { type AxisOrder, axisOrderOf } from "../src/index.js";

it("still has axisOrderOf, which is that of @wms-ts/epsg", () => {
  expect(axisOrderOf).toBe(epsg.axisOrderOf);
  expect(axisOrderOf("EPSG:4326")).toBe("north-east");
  expectTypeOf<AxisOrder>().toEqualTypeOf<epsg.AxisOrder>();
});
