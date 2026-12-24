const HTTP = `<DCPType><HTTP><Get>
  <OnlineResource xlink:type="simple" xlink:href="http://example.com/wms?"/>
</Get></HTTP></DCPType>`;

/** Capabilities of WMS 1.3.0, with `layers` in the root layer. */
export function capabilitiesXml(layers: string, version = `version="1.3.0"`): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<WMS_Capabilities ${version} xmlns="http://www.opengis.net/wms"
    xmlns:sld="http://www.opengis.net/sld" xmlns:xlink="http://www.w3.org/1999/xlink">
  <Service>
    <Name>WMS</Name>
    <Title>Example</Title>
    <OnlineResource xlink:type="simple" xlink:href="http://example.com/"/>
  </Service>
  <Capability>
    <Request>
      <GetCapabilities><Format>text/xml</Format>${HTTP}</GetCapabilities>
      <GetMap><Format>image/png</Format>${HTTP}</GetMap>
      <sld:GetLegendGraphic><Format>image/png</Format>${HTTP}</sld:GetLegendGraphic>
    </Request>
    <Exception><Format>XML</Format></Exception>
    <Layer><Title>World</Title><CRS>EPSG:4326</CRS>${layers}</Layer>
  </Capability>
</WMS_Capabilities>`;
}
