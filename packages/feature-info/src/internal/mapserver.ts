import type { XmlDocument } from "@xmlez/adapter";

import { asCollection } from "./as-collection.js";

/**
 * The document that MapServer would write if it had the elements of GML for
 * collections. It writes the layers right in the root element, and the features
 * right in their layer. Both are told by their place: their names end in `_layer` and
 * `_feature`, unless the metadata of the server give others.
 */
export function withFeatureMembers([root]: XmlDocument): XmlDocument {
  return [asCollection(root, (layer) => asCollection(layer, (feature) => feature))];
}
