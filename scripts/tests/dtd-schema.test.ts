import { describe, expect, it } from "vitest";

import { changeAttributeTypes } from "../generate/attribute-types.ts";
import { schemaOfDtd } from "../generate/dtd-schema.ts";

const DTD = `<!ELEMENT a (b*)>
<!ATTLIST a on (0 | 1) "0" size CDATA #REQUIRED version CDATA #FIXED "1" xmlns:x CDATA #FIXED "urn:x" x:y CDATA #IMPLIED>
<!ELEMENT b EMPTY>
<!ATTLIST b on (0 | 1) "0">`;
const URL_OF_DTD = "http://example.com/a/b.dtd";
const load = (): Promise<string> => Promise.resolve(DTD);

describe("schemaOfDtd", () => {
  it("gives the schema of a DTD, and those that it imports", async () => {
    const { location, load: read } = await schemaOfDtd(URL_OF_DTD, load, {});
    const xml = await read(location);
    expect(xml).toContain('<xs:element name="a">');
    const [, imported = ""] = /schemaLocation="([^"]+)"/.exec(xml) ?? [];
    expect(await read(imported)).toContain('targetNamespace="urn:x"');
    await expect(read("other.xsd")).rejects.toThrow(/other\.xsd/);
  });

  it("changes the types of attributes", async () => {
    const { location, load: read } = await schemaOfDtd(URL_OF_DTD, load, {
      a: { on: "xs:boolean" },
    });
    expect(await read(location)).toMatch(/name="on"[^>]*type="xs:boolean"/);
  });
});

describe("changeAttributeTypes", () => {
  const xsd = `<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema"><xs:element name="a"><xs:complexType><xs:attribute name="on" default="0"><xs:simpleType><xs:restriction base="xs:NMTOKEN"><xs:enumeration value="0"/></xs:restriction></xs:simpleType></xs:attribute><xs:attribute name="size" type="xs:string" use="required"/><xs:attribute name="version" type="xs:string" fixed="1"/></xs:complexType></xs:element><xs:element name="b"><xs:complexType><xs:attribute name="on" type="xs:string"/></xs:complexType></xs:element></xs:schema>`;

  it("changes only the attributes that are named, and keeps whether they are required", () => {
    const changed = changeAttributeTypes(xsd, {
      a: { on: "xs:boolean", size: "xs:double", version: "xs:string" },
    });
    expect(changed).toContain('<xs:attribute name="on" type="xs:boolean"');
    expect(changed).toMatch(/<xs:attribute name="size" type="xs:double" use="required"/);
    expect(changed).toMatch(/<xs:attribute name="version" type="xs:string"\s*(?:\/>|><\/)/);
    expect(changed).toContain(
      '<xs:element name="b"><xs:complexType><xs:attribute name="on" type="xs:string"',
    );
  });

  it("throws for an attribute that the schema does not have", () => {
    expect(() => changeAttributeTypes(xsd, { a: { off: "xs:boolean" } })).toThrow(/a\/@off/);
    expect(() => changeAttributeTypes(xsd, { c: { on: "xs:boolean" } })).toThrow(/c\/@on/);
  });
});
