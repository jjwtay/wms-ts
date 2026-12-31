/**
 * The operations that servers add to WMS 1.3.0. The standard has a place for them: an element in
 * a namespace of the server that substitutes `wms:_ExtendedOperation`. Each server has a schema
 * for that, as its answer to `GetSchemaExtension`. The ones here declare the elements as those do.
 */

/** An operation that a server adds, in a namespace of its own. */
export interface VendorOperation {
  /** The name of the element. */
  readonly name: string;
  /** The namespace of the element. */
  readonly namespace: string;
  /** The prefix that the server uses for it, which its `kind` has too. */
  readonly prefix: string;
  /** The name of its type, since several servers can have an operation of the same name. */
  readonly typeName: string;
  /** What it is, for the documentation of its type. */
  readonly doc: string;
}

const XS = "http://www.w3.org/2001/XMLSchema";
const WMS = "http://www.opengis.net/wms";
const WMS_SCHEMA = "http://schemas.opengis.net/wms/1.3.0/capabilities_1_3_0.xsd";

/** Where a schema that is written here is loaded from. No such host can exist. */
const locationOf = (name: string): string => `http://wms-ts.invalid/${name}.xsd`;

const importOf = (namespace: string, location: string): string =>
  `<xs:import namespace="${namespace}" schemaLocation="${location}"/>`;

function operationSchema({ name, namespace, prefix, doc }: VendorOperation): string {
  return `<xs:schema xmlns:xs="${XS}" xmlns:wms="${WMS}" xmlns:${prefix}="${namespace}" targetNamespace="${namespace}">
  ${importOf(WMS, WMS_SCHEMA)}
  <xs:element name="${name}" type="wms:OperationType" substitutionGroup="wms:_ExtendedOperation">
    <xs:annotation><xs:documentation>${doc}</xs:documentation></xs:annotation>
  </xs:element>
</xs:schema>`;
}

/**
 * A schema that has that of the standard, at the URL `base` for `namespace`, and `operations`;
 * with the schemas that it imports, by their location.
 */
export function vendorSchemas(
  base: string,
  namespace: string,
  operations: readonly VendorOperation[],
): { readonly location: string; readonly schemas: ReadonlyMap<string, string> } {
  const location = locationOf("all");
  const imports = [
    importOf(namespace, base),
    ...operations.map((operation) => importOf(operation.namespace, locationOf(operation.prefix))),
  ];
  const all = `<xs:schema xmlns:xs="${XS}">\n  ${imports.join("\n  ")}\n</xs:schema>`;
  return {
    location,
    schemas: new Map([
      [location, all],
      ...operations.map((operation): [string, string] => [
        locationOf(operation.prefix),
        operationSchema(operation),
      ]),
    ]),
  };
}

/** The prefix of each namespace, with which the kinds of operations of the same name differ. */
export function vendorKindPrefixes(
  operations: readonly VendorOperation[],
): Readonly<Record<string, string>> {
  return Object.fromEntries(operations.map(({ namespace, prefix }) => [namespace, prefix]));
}

/**
 * Gives the type of each operation its name. The generated one is that of the element, with a
 * number when several have the same.
 */
export function nameVendorTypes(code: string, operations: readonly VendorOperation[]): string {
  const names = new Map(
    operations.map(({ name, namespace, prefix, typeName }) => {
      const tags = `@xmlRoot ${name}\n * @xmlNamespace ${namespace} ${prefix}\n */\nexport interface `;
      const start = code.indexOf(tags);
      const [generated] = /^\w+/.exec(start < 0 ? "" : code.slice(start + tags.length)) ?? [];
      if (generated === undefined) {
        throw new Error(`The generated types have no ${prefix}:${name} for ${typeName}`);
      }
      return [generated, typeName] as const;
    }),
  );
  // Comments and strings have the names of elements, which stay as they are.
  return code.replace(/\/\*[\s\S]*?\*\/|"[^"]*"|\b\w+\b/g, (token) => names.get(token) ?? token);
}
