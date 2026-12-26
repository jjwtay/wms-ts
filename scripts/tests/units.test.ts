import { describe, expect, it } from "vitest";

import { unitIn, unitRunsOf } from "../../packages/epsg/src/internal/unit-table.ts";
import { readUnitExtract, unitExtract, type Units } from "../generate/unit-extract.ts";
import { unitTableOf } from "../generate/unit-table.ts";
import { unitsOf } from "../generate/units.ts";

const axis = (system: number, position: number, unit: number) =>
  `INSERT INTO "axis" VALUES('EPSG','${system}${position}','Easting','X','east','EPSG','${system}',${position},'EPSG','${unit}');`;
const projected = (code: number, system: number) =>
  `INSERT INTO "projected_crs" VALUES('EPSG','${code}','A map',NULL,'EPSG','${system}','EPSG','4326','EPSG','1',NULL,0);`;
const geodetic = (code: number, system: number, kind = "geographic 2D") =>
  `INSERT INTO "geodetic_crs" VALUES('EPSG','${code}','A globe','','${kind}','EPSG','${system}','EPSG','6326',NULL,0);`;

const SQL = [
  `INSERT INTO "unit_of_measure" VALUES('EPSG','9001','metre','length',1.0,NULL,0);`,
  `INSERT INTO "unit_of_measure" VALUES('EPSG','9003','US survey foot','length',3.04800609601219241e-01,NULL,0);`,
  `INSERT INTO "unit_of_measure" VALUES('EPSG','9122','degree','angle',1.74532925199432781e-02,NULL,0);`,
  `INSERT INTO "unit_of_measure" VALUES('EPSG','9116','degree minute second','angle',NULL,NULL,0);`,
  axis(1, 1, 9001),
  axis(1, 2, 9001),
  axis(2, 1, 9003),
  axis(2, 2, 9003),
  axis(3, 1, 9122),
  axis(3, 2, 9122),
  axis(4, 1, 9116),
  axis(4, 2, 9116),
  axis(5, 1, 9122),
  axis(5, 2, 9122),
  axis(5, 3, 9001),
  axis(6, 1, 9001),
  axis(6, 2, 9003),
  projected(20, 1),
  projected(21, 1),
  projected(22, 2),
  geodetic(30, 3),
];

const UNITS: Units = {
  meters: new Map([
    ["metre", 1],
    ["US survey foot", 0.304800609601219241],
    ["degree", 0.0174532925199432781 * 6378137],
  ]),
  codes: new Map([
    [20, "metre"],
    [21, "metre"],
    [22, "US survey foot"],
    [30, "degree"],
  ]),
};
const TEXT = `# Source: EPSG v1 of PROJ 2
# metre = 1
# US survey foot = 0.30480060960121924
# degree = 111319.49079327346
20-21 metre
22 US survey foot
30 degree
`;

describe("unitsOf", () => {
  it("has the unit of each system for maps, in meters", () => {
    expect(unitsOf(SQL.join("\n"))).toEqual(UNITS);
  });

  it("leaves out what has no single unit, or not one with a size", () => {
    const more = [projected(23, 6), geodetic(31, 4), geodetic(32, 5, "geographic 3D")];
    expect(unitsOf([...SQL, ...more].join("\n"))).toEqual(UNITS);
  });
});

describe("the extract of the units", () => {
  it("has the units, and a line for the codes that follow each other", () => {
    expect(unitExtract(UNITS, "EPSG v1 of PROJ 2")).toBe(TEXT);
  });

  it("is read back, with its source", () => {
    expect(readUnitExtract(TEXT)).toEqual({ source: "EPSG v1 of PROJ 2", ...UNITS });
  });

  it.each([
    ["without a source", "20 metre\n", "has no source"],
    ["with an unknown unit", "# Source: a\n# metre = 1\n20 foot\n", "Line 3 is not"],
    ["with a unit without a size", "# Source: a\n# metre = 0\n20 metre\n", "Line 2 is not"],
    ["that is not sorted", "# Source: a\n# metre = 1\n5 metre\n5 metre\n", "Line 4 is not"],
  ])("is refused %s", (_name, text, message) => {
    expect(() => readUnitExtract(text)).toThrow(message);
  });
});

describe("unitTableOf", () => {
  it("is read back by the package, with nothing for other codes", () => {
    const codes = new Map(UNITS.codes);
    for (let code = 5000; code < 9000; code += 1) {
      codes.set(code, code < 7000 ? "metre" : "degree");
    }
    const { meters, runs } = unitTableOf({ ...UNITS, codes });
    const read = unitRunsOf(runs);
    for (let code = 0; code < 10_000; code += 1) {
      const unit = codes.get(code);
      expect(unitIn(read, meters, code)).toBe(unit && UNITS.meters.get(unit));
    }
  });
});
