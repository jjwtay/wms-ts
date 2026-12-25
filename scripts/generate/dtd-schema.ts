/**
 * Versions of WMS before 1.3.0 have a DTD and no XML Schema. `@xmlez/dtd`
 * converts it, so that types and a parser are generated as from any other.
 */
import { type DtdDiagnostic, dtdToXsd } from "@xmlez/dtd";

import { type AttributeTypes, changeAttributeTypes } from "./attribute-types.ts";

/** Schemas that are only in memory. */
export interface ConvertedSchema {
  /** Where the main schema is, for `load`. */
  readonly location: string;
  /** Gives the main schema, and those that it imports. */
  readonly load: (location: string) => Promise<string>;
  /** What the schema cannot say of the DTD. */
  readonly diagnostics: readonly DtdDiagnostic[];
}

/** The schema of the DTD at the URL `dtd`, which `load` reads, with the types of `types`. */
export async function schemaOfDtd(
  dtd: string,
  load: (location: string) => Promise<string>,
  types: AttributeTypes,
): Promise<ConvertedSchema> {
  const { documents, diagnostics } = await dtdToXsd(dtd, { load });
  const [main, ...imported] = documents;
  if (main === undefined) {
    throw new Error(`${dtd} has no elements`);
  }
  const schemas = new Map([
    [main.location, changeAttributeTypes(main.xml, types)],
    ...imported.map(({ location, xml }) => [location, xml] as const),
  ]);
  return {
    location: main.location,
    load: async (location) => {
      const xml = schemas.get(location);
      if (xml === undefined) {
        throw new Error(`${dtd} has no schema "${location}"`);
      }
      return xml;
    },
    diagnostics,
  };
}
