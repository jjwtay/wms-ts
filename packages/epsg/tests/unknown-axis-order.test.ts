import { expect, expectTypeOf, it } from "vitest";

import { UnknownAxisOrderError } from "../src/index.js";

it("says which system is not known, and what to do", () => {
  const error = new UnknownAxisOrderError("EPSG:99999");
  expect(error).toBeInstanceOf(Error);
  expect(error).toMatchObject({
    name: "UnknownAxisOrderError",
    crs: "EPSG:99999",
    message: `The axis order of "EPSG:99999" is not known: pass it as axisOrder`,
  });
  expectTypeOf(error.crs).toEqualTypeOf<string>();
});
