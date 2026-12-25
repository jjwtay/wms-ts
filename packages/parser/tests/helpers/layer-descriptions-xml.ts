/** Answers to DescribeLayer, written with the structure that servers give theirs. */

const NAMESPACES = `xmlns="http://www.opengis.net/sld" xmlns:se="http://www.opengis.net/se" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"`;

/** A response of SLD 1.1.0 with `content`. */
export const response = (content: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>
<DescribeLayerResponse ${NAMESPACES} xsi:schemaLocation="http://www.opengis.net/sld http://schemas.opengis.net/sld/1.1.0/DescribeLayer.xsd">
<Version>1.1.0</Version>
${content}
</DescribeLayerResponse>`;

/** As MapServer and QGIS Server write it: without a URL when no WFS is set up. */
export const SLD: string = response(`<LayerDescription>
  <owsType>wfs</owsType>
  <se:OnlineResource xlink:type="simple" xlink:href="https://example.com/ows?map=a&amp;b=c"/>
  <TypeName>
    <se:FeatureTypeName>t:roads</se:FeatureTypeName>
  </TypeName>
</LayerDescription>
<LayerDescription>
  <owsType>wfs</owsType>
  <se:OnlineResource xlink:type="simple"/>
  <TypeName>
    <se:FeatureTypeName>cities</se:FeatureTypeName>
  </TypeName>
</LayerDescription>`);

/** A coverage, whose name is in the element `name` of SE. */
export const coverage = (name: string): string =>
  response(
    `<LayerDescription><owsType>wcs</owsType><se:OnlineResource xlink:type="simple" xlink:href="https://example.com/wcs"/><TypeName><se:${name}>dem</se:${name}></TypeName></LayerDescription>`,
  );

/** As GeoServer writes it, whatever the version of the request is. */
export const OLD = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE WMS_DescribeLayerResponse SYSTEM "https://example.com/schemas/wms/1.1.1/WMS_DescribeLayerResponse.dtd">
<WMS_DescribeLayerResponse version="1.3.0">
  <LayerDescription name="topp:states" wfs="https://example.com/wfs?" owsURL="https://example.com/wfs?" owsType="WFS">
    <Query typeName="topp:states"/>
  </LayerDescription>
  <LayerDescription name="nurc:dem" owsURL="https://example.com/wcs?" owsType="WCS"><Query typeName="dem"/></LayerDescription>
  <LayerDescription name="base"/>
</WMS_DescribeLayerResponse>`;
