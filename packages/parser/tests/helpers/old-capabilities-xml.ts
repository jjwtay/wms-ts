const HTTP = `<DCPType><HTTP>
  <Get><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/wms?"/></Get>
  <Post><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/post"/></Post>
</HTTP></DCPType>`;

/** Capabilities of WMS 1.1.0 or 1.1.1, with `layers` in the root layer. */
export function oldCapabilitiesXml(layers: string, version = `version="1.1.1"`): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE WMT_MS_Capabilities SYSTEM "http://example.com/capabilities.dtd" [
  <!ELEMENT VendorSpecificCapabilities (TileSet*)>
  <!ELEMENT TileSet (#PCDATA)>
]>
<WMT_MS_Capabilities ${version}>
  <Service>
    <Name>OGC:WMS</Name>
    <Title>Example</Title>
    <OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="http://example.com/"/>
  </Service>
  <Capability>
    <Request>
      <GetCapabilities><Format>application/vnd.ogc.wms_xml</Format>${HTTP}</GetCapabilities>
      <GetMap><Format>image/png</Format><Format>image/gif</Format>${HTTP}</GetMap>
    </Request>
    <Exception><Format>application/vnd.ogc.se_xml</Format></Exception>
    <VendorSpecificCapabilities><TileSet queryable="true">a</TileSet></VendorSpecificCapabilities>
    <UserDefinedSymbolization SupportSLD="1" UserLayer="0" UserStyle="1" RemoteWFS="0"/>
    <Layer><Title>World</Title><SRS>EPSG:4326 EPSG:3857</SRS>${layers}</Layer>
  </Capability>
</WMT_MS_Capabilities>`;
}
