/** Generates a target's TypeScript types from its schema or DTD with `@xmlez/xsd-codegen`. */
import path from "node:path";

import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { generateTypesFromXsd } from "@xmlez/xsd-codegen";

import { changeDtd } from "./change-dtd.ts";
import { DOWNLOADED_SCHEMAS, downloadedSchema } from "./downloaded-schemas.ts";
import { schemaOfDtd } from "./dtd-schema.ts";
import type { GenerateTarget } from "./targets.ts";
import { nameVendorTypes, vendorKindPrefixes, vendorSchemas } from "./vendor-operations.ts";
import { vendoredSchemaLoader } from "./vendored-schemas.ts";
import { checkWarnings } from "./warnings.ts";

/** Reads a schema from its committed copy, or downloads one that has none. */
function schemaLoader(root: string): (location: string) => Promise<string> {
  const vendored = vendoredSchemaLoader(path.join(root, "schemas"));
  const cacheDir = path.join(root, "node_modules/.cache/wms-ts-schemas");
  return (location) => {
    const sha256 = DOWNLOADED_SCHEMAS[location];
    return sha256 === undefined ? vendored(location) : downloadedSchema(location, sha256, cacheDir);
  };
}

/** The types module of `target`. Throws when its schema has a warning that is not known. */
export async function generateTypesModule(target: GenerateTarget, root: string): Promise<string> {
  const { schema, attributeTypes, dtdChanges = [], vendors, knownWarnings } = target;
  const loader = schemaLoader(root);
  const { location, load, diagnostics } =
    attributeTypes === undefined
      ? { location: schema, load: loader, diagnostics: [] }
      : await schemaOfDtd(
          schema,
          async (url) => changeDtd(await loader(url), url === schema ? dtdChanges : []),
          attributeTypes,
        );
  const operations = vendors?.operations ?? [];
  const added = vendors && vendorSchemas(location, vendors.namespace, operations);
  const generated = await generateTypesFromXsd(added?.location ?? location, {
    adapter: fastXmlParserAdapter,
    load: (url) => added?.schemas.get(url) ?? load(url),
    kindPrefixes: vendorKindPrefixes(operations),
  });
  checkWarnings(schema, [...diagnostics, ...generated.diagnostics], knownWarnings);
  return nameVendorTypes(generated.code, operations);
}
