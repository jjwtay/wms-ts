import type { XmlReadReport, XmlReadReportReason } from "@xmlez/adapter";

import { attributesOf, elementsIn, type NamedElement } from "./named-element.js";

const XSI = "{http://www.w3.org/2001/XMLSchema-instance}";

type Tell = (report: XmlReadReport) => void;

/** The names that an element can have in it, and of which there can be one only. */
interface Known {
  readonly elements?: readonly string[];
  readonly single?: readonly string[];
  readonly attributes?: readonly string[];
}

function tellUnknownAttributes(parent: NamedElement, known: readonly string[], tell: Tell): void {
  for (const name of attributesOf(parent).keys()) {
    if (!known.includes(name) && !name.startsWith(XSI)) {
      const path = `${parent.path}/@${name.replace(/^\{.*\}/, "")}`;
      tell({ reason: "unknownAttribute", path, name, message: "unknown attribute" });
    }
  }
}

/**
 * The elements in `parent` that are known, and the first only of those that are `single`.
 * Tells of the others, and of the attributes that are not known.
 */
export function knownElements(
  parent: NamedElement,
  { elements = [], single = [], attributes = [] }: Known,
  tell: Tell,
): readonly NamedElement[] {
  tellUnknownAttributes(parent, attributes, tell);
  const all = elementsIn(parent);
  const leaveOut = (
    left: readonly NamedElement[],
    reason: XmlReadReportReason,
    message: string,
  ): void => {
    for (const { path, name } of left) {
      tell({ reason, path, name, message });
    }
  };
  const isKnown = ({ name }: NamedElement): boolean =>
    elements.includes(name) || single.includes(name);
  const known = all.filter(isKnown);
  const isExtra = (child: NamedElement): boolean =>
    single.includes(child.name) && known.find(({ name }) => name === child.name) !== child;
  leaveOut(
    all.filter((child) => !isKnown(child)),
    "unknownElement",
    "unknown element",
  );
  leaveOut(known.filter(isExtra), "tooMany", "expected at most one");
  return known.filter((child) => !isExtra(child));
}
