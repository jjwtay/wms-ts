import {
  getAttributes,
  getChildren,
  getTagName,
  isXmlText,
  type XmlDocument,
  type XmlElement,
} from "@xmlez/adapter";

type Scope = ReadonlyMap<string, string>;

/** An element with its full name, for the documents that are read without a generated parser. */
export interface NamedElement {
  readonly element: XmlElement;
  /** `{namespace-uri}name`, or `name` without a namespace. */
  readonly name: string;
  /** Where it is, as in the reports of the generated parsers. */
  readonly path: string;
  /** The namespaces that are declared for it, by their prefix. */
  readonly scope: Scope;
}

const localName = (name: string): string => name.replace(/^(?:\{.*\}|.*:)/, "");

function scopeOf(element: XmlElement, parent: Scope): Scope {
  const declared = Object.entries(getAttributes(element))
    .filter(([name]) => /^xmlns(?::|$)/.test(name))
    .map(([name, uri]) => [name.slice("xmlns:".length), uri] as const);
  return declared.length === 0 ? parent : new Map([...parent, ...declared]);
}

function fullName(name: string, prefix: string, scope: Scope): string {
  const uri = scope.get(prefix) ?? "";
  return uri === "" ? name : `{${uri}}${localName(name)}`;
}

function elementName(element: XmlElement, scope: Scope): string {
  const tag = getTagName(element);
  return fullName(tag, tag.includes(":") ? tag.slice(0, tag.indexOf(":")) : "", scope);
}

/** The root element of `document`. */
export function rootOf([element]: XmlDocument): NamedElement {
  const scope = scopeOf(element, new Map());
  const name = elementName(element, scope);
  return { element, name, path: `/${localName(name)}`, scope };
}

/** The elements in `parent`. The path of one has an index when there are more with its name. */
export function elementsIn(parent: NamedElement): readonly NamedElement[] {
  const found = getChildren(parent.element).flatMap((element) => {
    if (isXmlText(element)) {
      return [];
    }
    const scope = scopeOf(element, parent.scope);
    return [{ element, name: elementName(element, scope), scope }];
  });
  return found.map((child) => {
    const same = found.filter(({ name }) => name === child.name);
    const index = same.length === 1 ? "" : `[${same.indexOf(child)}]`;
    return { ...child, path: `${parent.path}/${localName(child.name)}${index}` };
  });
}

/** The attributes of an element by their full names, without the declarations of namespaces. */
export function attributesOf({ element, scope }: NamedElement): ReadonlyMap<string, string> {
  return new Map(
    Object.entries(getAttributes(element))
      .filter(([name]) => !/^xmlns(?::|$)/.test(name))
      .map(([name, value]) => [
        name.includes(":") ? fullName(name, name.slice(0, name.indexOf(":")), scope) : name,
        value,
      ]),
  );
}

/** The text right in an element, without the white space around it. */
export function trimmedText({ element }: NamedElement): string {
  return getChildren(element)
    .map((node) => (isXmlText(node) ? node["#text"] : ""))
    .join("")
    .trim();
}
