import { describe, expect, it } from "vitest";

import {
  nameVendorTypes,
  vendorKindPrefixes,
  type VendorOperation,
  vendorSchemas,
} from "../generate/vendor-operations.ts";

const OPERATIONS: readonly VendorOperation[] = [
  { name: "GetStyles", prefix: "a", namespace: "urn:a", typeName: "AlphaGetStyles", doc: "Of A." },
  { name: "GetStyles", prefix: "b", namespace: "urn:b", typeName: "BetaGetStyles", doc: "Of B." },
];

describe("vendorSchemas", () => {
  const { location, schemas } = vendorSchemas(
    "http://example.com/base.xsd",
    "urn:base",
    OPERATIONS,
  );

  it("has a schema that imports that of the standard and one for each namespace", () => {
    const all = schemas.get(location) ?? "";
    expect(all).toContain(`namespace="urn:base" schemaLocation="http://example.com/base.xsd"`);
    const imported = [...all.matchAll(/schemaLocation="([^"]*)"/g)].map(([, url = ""]) => url);
    expect(imported).toHaveLength(3);
    expect(imported.slice(1).every((url) => schemas.has(url))).toBe(true);
  });

  it("declares each operation in its namespace, where WMS has a place for it", () => {
    const [, first, second] = [...schemas.values()];
    expect(first).toContain(`targetNamespace="urn:a"`);
    expect(first).toContain(
      `<xs:element name="GetStyles" type="wms:OperationType" substitutionGroup="wms:_ExtendedOperation">`,
    );
    expect(first).toContain("<xs:documentation>Of A.</xs:documentation>");
    expect(second).toContain(`targetNamespace="urn:b"`);
  });

  it("declares the prefix of the server, which the XML is written with", () => {
    const [, first, second] = [...schemas.values()];
    expect(first).toContain(`xmlns:a="urn:a"`);
    expect(second).toContain(`xmlns:b="urn:b"`);
  });
});

it("gives the prefix of each namespace, which tells the kinds apart", () => {
  expect(vendorKindPrefixes(OPERATIONS)).toEqual({ "urn:a": "a", "urn:b": "b" });
});

describe("nameVendorTypes", () => {
  const CODE = `/** @xmlRoot GetStyles\n * @xmlNamespace urn:a a\n */
export interface GetStyles extends OperationType {
  /** @xmlKind GetStyles */
  readonly kind: "a:GetStyles";
}

/** @xmlRoot GetStyles\n * @xmlNamespace urn:b b\n */
export interface GetStylesElement extends OperationType {
  /** @xmlKind GetStyles */
  readonly kind: "b:GetStyles";
}

export interface Request {
  readonly all: readonly (Other | GetStyles | GetStylesElement)[];
}
`;

  it("names the types, and leaves the names of the elements", () => {
    const code = nameVendorTypes(CODE, OPERATIONS);
    expect(code).toContain("export interface AlphaGetStyles extends");
    expect(code).toContain("export interface BetaGetStyles extends");
    expect(code).toContain("(Other | AlphaGetStyles | BetaGetStyles)[]");
    expect(code.match(/@xmlRoot GetStyles\n/g)).toHaveLength(2);
    expect(code.match(/@xmlKind GetStyles /g)).toHaveLength(2);
    expect(code).toContain(`"a:GetStyles"`);
    expect(code).not.toContain("GetStylesElement");
  });

  it("leaves the documentation", () => {
    const documented = CODE.replaceAll(
      "/** @xmlRoot",
      "/**\n * The operation GetStyles.\n *\n * @xmlRoot",
    );
    const code = nameVendorTypes(documented, OPERATIONS);
    expect(code.match(/The operation GetStyles\./g)).toHaveLength(2);
    expect(code).toContain("export interface BetaGetStyles extends");
  });

  it("throws when the types do not have an operation", () => {
    expect(() => nameVendorTypes("", OPERATIONS)).toThrow(/AlphaGetStyles/);
  });

  it("leaves types without such operations as they are", () => {
    expect(nameVendorTypes(CODE, [])).toBe(CODE);
  });
});
