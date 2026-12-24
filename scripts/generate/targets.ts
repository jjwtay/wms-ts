/** What is generated: a types module and a parser module for each kind of document. */

/** The npm name of the package that has the types. */
export const TYPES_PACKAGE = "@wms-ts/wms130";

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** The URL of the schema; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /** Where the types are written, relative to the repository root. */
  readonly types: string;
  /** Where the parser is written, relative to the repository root. */
  readonly parser: string;
  /** The warnings of the schema that are accepted; see `warnings.ts`. */
  readonly knownWarnings: readonly string[];
}

function target(name: string, schema: string): GenerateTarget {
  return {
    schema,
    types: `packages/wms130/src/generated/${name}.ts`,
    parser: `packages/parser/src/generated/${name}.xml.ts`,
    knownWarnings: [],
  };
}

export const TARGETS: readonly GenerateTarget[] = [
  // It imports capabilities_1_3_0.xsd, and adds sld:GetLegendGraphic, sld:DescribeLayer and
  // sld:UserDefinedSymbolization, which the types would not have without it.
  target("capabilities", "http://schemas.opengis.net/sld/1.1.0/sld_capabilities.xsd"),
  target("exceptions", "http://schemas.opengis.net/wms/1.3.0/exceptions_1_3_0.xsd"),
];
