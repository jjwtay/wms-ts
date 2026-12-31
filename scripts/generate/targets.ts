/** What is generated: a types module and a parser module for each kind of document. */
import type { AttributeTypes } from "./attribute-types.ts";
import type { DtdChanges } from "./change-dtd.ts";
import type { VendorOperation } from "./vendor-operations.ts";

/** A schema to generate types and a parser from. */
export interface GenerateTarget {
  /** The URL of the schema; it and its imports are read from `schemas/`, or downloaded. */
  readonly schema: string;
  /** Is there when `schema` is a DTD: the types of its attributes that are not text. */
  readonly attributeTypes?: AttributeTypes;
  /** What is added to the DTD before it is converted, when servers use more than it has. */
  readonly dtdChanges?: DtdChanges;
  /** What servers add to a schema that is not a DTD, and the namespace of that schema. */
  readonly vendors?: {
    readonly namespace: string;
    readonly operations: readonly VendorOperation[];
  };
  /** The npm name of the package that has the types. */
  readonly typesPackage: string;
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
    typesPackage: "@wms-ts/wms130",
    types: `packages/wms130/src/generated/${name}.ts`,
    parser: `packages/parser/src/generated/${name}.xml.ts`,
    knownWarnings: [],
  };
}

const BOX = { minx: "xs:double", miny: "xs:double", maxx: "xs:double", maxy: "xs:double" };
const IMAGE_SIZE = { width: "xs:positiveInteger", height: "xs:positiveInteger" };

const SYMBOLIZATION = {
  SupportSLD: "xs:boolean",
  UserLayer: "xs:boolean",
  UserStyle: "xs:boolean",
  RemoteWFS: "xs:boolean",
};

/**
 * The types that these attributes have in the schema of 1.3.0. `ScaleHint` is not
 * here: GeoServer writes `max="Infinity"`, which is no number in XML Schema, and the
 * whole element would be dropped.
 */
const TYPES_1_1_1: AttributeTypes = {
  // The DTD fixes it to 1.1.1, and the parser reads 1.1.0 too.
  WMT_MS_Capabilities: { version: "xs:string" },
  UserDefinedSymbolization: SYMBOLIZATION,
  Layer: {
    queryable: "xs:boolean",
    cascaded: "xs:nonNegativeInteger",
    opaque: "xs:boolean",
    noSubsets: "xs:boolean",
    fixedWidth: "xs:nonNegativeInteger",
    fixedHeight: "xs:nonNegativeInteger",
  },
  LatLonBoundingBox: BOX,
  BoundingBox: { ...BOX, resx: "xs:double", resy: "xs:double" },
  Extent: { nearestValue: "xs:boolean", multipleValues: "xs:boolean", current: "xs:boolean" },
  LogoURL: IMAGE_SIZE,
  LegendURL: IMAGE_SIZE,
  // The DTD has TC211 and FGDC, and servers write others, such as ISO19115:2003.
  MetadataURL: { type: "xs:string" },
};

/** `ScaleHint` is text here too. */
const TYPES_1_0_0: AttributeTypes = {
  UserDefinedSymbolization: SYMBOLIZATION,
  Layer: { queryable: "xs:boolean" },
  LatLonBoundingBox: BOX,
  BoundingBox: BOX,
};

/**
 * What servers have in 1.0.0 and its DTD does not: a parser with the DTD alone drops it.
 *
 * - `SGI`, in the example of OGC, which adds it in its own document.
 * - `BMP`, `PNG8`, `PNG24`, `PNG32`, `XML` and `GetStyles`, of ArcGIS Server.
 * - `UserDefinedSymbolization`, of MapServer, where 1.1.1 has it.
 */
const CHANGES_1_0_0: DtdChanges = [
  ['| PPM | BLANK "', '| PPM | BLANK | SGI | BMP | PNG8 | PNG24 | PNG32 | XML "'],
  [
    "<!ELEMENT GIF EMPTY>",
    ["SGI", "BMP", "PNG8", "PNG24", "PNG32", "XML", "GIF"]
      .map((name) => `<!ELEMENT ${name} EMPTY>`)
      .join("\n"),
  ],
  ["(Map | Capabilities | FeatureInfo)+", "(Map | Capabilities | FeatureInfo | GetStyles)+"],
  [
    "<!ELEMENT FeatureInfo (Format, DCPType+)>",
    "<!ELEMENT FeatureInfo (Format, DCPType+)>\n<!ELEMENT GetStyles (Format, DCPType+)>",
  ],
  [
    "(Request, Exception?, VendorSpecificCapabilities?, Layer?) >",
    `(Request, Exception?, VendorSpecificCapabilities?, UserDefinedSymbolization?, Layer?) >
<!ELEMENT UserDefinedSymbolization EMPTY>
<!ATTLIST UserDefinedSymbolization
  SupportSLD (0 | 1) "0" UserLayer (0 | 1) "0" UserStyle (0 | 1) "0" RemoteWFS (0 | 1) "0">`,
  ],
];

/**
 * `GetStyles`, which gives the styles of layers as SLD. SLD 1.1.0 has it no more, so each server
 * has it in a namespace of its own.
 */
const GET_STYLES: readonly VendorOperation[] = [
  {
    name: "GetStyles",
    prefix: "ms",
    namespace: "http://mapserver.gis.umn.edu/mapserver",
    typeName: "MapServerGetStyles",
    doc: "The operation GetStyles of MapServer, which gives the styles of layers as SLD.",
  },
  {
    name: "GetStyles",
    prefix: "esri_wms",
    namespace: "http://www.esri.com/wms",
    typeName: "EsriGetStyles",
    doc: "The operation GetStyles of ArcGIS Server, which gives the styles of layers as SLD.",
  },
  {
    name: "GetStyles",
    prefix: "qgs",
    namespace: "http://www.qgis.org/wms",
    typeName: "QgisGetStyles",
    doc: "The operation GetStyles of QGIS Server, which gives the styles of layers as SLD.",
  },
];

/** Each server declares what is in it, in its own document. */
const VENDOR_WARNING =
  "Element VendorSpecificCapabilities is used, but not declared: it can have any content";

export const TARGETS: readonly GenerateTarget[] = [
  // It imports capabilities_1_3_0.xsd, and adds sld:GetLegendGraphic, sld:DescribeLayer and
  // sld:UserDefinedSymbolization, which the types would not have without it.
  {
    ...target("capabilities", "http://schemas.opengis.net/sld/1.1.0/sld_capabilities.xsd"),
    vendors: { namespace: "http://www.opengis.net/sld", operations: GET_STYLES },
  },
  target("exceptions", "http://schemas.opengis.net/wms/1.3.0/exceptions_1_3_0.xsd"),
  // For 1.1.0 too: the DTD of 1.1.1 has all that the one of 1.1.0 has.
  {
    schema: "http://schemas.opengis.net/wms/1.1.1/capabilities_1_1_1.dtd",
    attributeTypes: TYPES_1_1_1,
    typesPackage: "@wms-ts/wms111",
    types: "packages/wms111/src/generated/capabilities.ts",
    parser: "packages/parser/src/generated/capabilities-1-1-1.xml.ts",
    knownWarnings: [VENDOR_WARNING],
  },
  {
    schema: "http://schemas.opengis.net/wms/1.0.0/capabilities_1_0_0.dtd",
    attributeTypes: TYPES_1_0_0,
    dtdChanges: CHANGES_1_0_0,
    typesPackage: "@wms-ts/wms100",
    types: "packages/wms100/src/generated/capabilities.ts",
    parser: "packages/parser/src/generated/capabilities-1-0-0.xml.ts",
    knownWarnings: [VENDOR_WARNING],
  },
];
