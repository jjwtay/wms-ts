import type { XmlAdapter } from "@xmlez/adapter";
import { fastXmlParserAdapter } from "@xmlez/adapter-fast-xml-parser";
import { saxAdapter } from "@xmlez/adapter-sax";

import { xmldomAdapter } from "./xmldom-adapter.js";

/** The adapters that the README names, by what they parse with. */
export const ADAPTERS: readonly (readonly [string, XmlAdapter])[] = [
  ["fast-xml-parser", fastXmlParserAdapter],
  ["sax", saxAdapter],
  ["a DOMParser", xmldomAdapter],
];
