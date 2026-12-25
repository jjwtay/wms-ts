import { describe, expect, it } from "vitest";

import { changeDtd } from "../generate/change-dtd.ts";

const DTD = "<!ELEMENT a (b)><!ELEMENT b EMPTY>";

describe("changeDtd", () => {
  it("makes each change", () => {
    expect(
      changeDtd(DTD, [
        ["(b)", "(b | c)"],
        ["<!ELEMENT b EMPTY>", "<!ELEMENT b EMPTY><!ELEMENT c EMPTY>"],
      ]),
    ).toBe("<!ELEMENT a (b | c)><!ELEMENT b EMPTY><!ELEMENT c EMPTY>");
  });

  it("writes the new text as it is", () => {
    expect(changeDtd(DTD, [["(b)", "($&)"]])).toContain("<!ELEMENT a ($&)>");
  });

  it("throws when the text is not there, or more than once", () => {
    expect(() => changeDtd(DTD, [["(c)", ""]])).toThrow(/once.*\(c\)/);
    expect(() => changeDtd(DTD, [["<!ELEMENT", ""]])).toThrow(/once/);
  });
});
