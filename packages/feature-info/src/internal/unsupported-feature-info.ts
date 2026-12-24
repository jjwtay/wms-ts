/**
 * Is thrown for XML that is not a collection of features, such as the formats that
 * ArcGIS and QGIS Server have of their own for `text/xml`. Ask the server for GML, if
 * its capabilities list a format of it.
 */
export class UnsupportedFeatureInfoError extends Error {
  override readonly name = "UnsupportedFeatureInfoError";
  /** The name of the root element, as written: `FeatureInfoResponse`. */
  readonly root: string;

  /** @param root - The name of the root element. */
  constructor(root: string) {
    super(
      `<${root}> is not feature info that can be read: ask for GML, such as application/vnd.ogc.gml`,
    );
    this.root = root;
  }
}
