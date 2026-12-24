import { DOMParser, onErrorStopParsing } from "@xmldom/xmldom";
import type { XmlAdapter } from "@xmlez/adapter";
import { createDomParserAdapter } from "@xmlez/adapter-domparser";

/** Stops at errors, as the `DOMParser` of a browser does. */
class StrictDOMParser extends DOMParser {
  constructor() {
    super({ onError: onErrorStopParsing });
  }
}

/** The adapter for browsers, with a `DOMParser` for Node.js. */
export const xmldomAdapter: XmlAdapter = createDomParserAdapter({ DOMParser: StrictDOMParser });
