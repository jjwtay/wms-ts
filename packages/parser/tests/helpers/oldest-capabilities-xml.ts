const HTTP = `<DCPType><HTTP>
  <Post onlineResource="http://example.com/post"/><Get onlineResource="http://example.com/wms?"/>
</HTTP></DCPType>`;

/** Capabilities of WMS 1.0.0, with `layers` in the root layer, and with what servers add to the DTD. */
export function oldestCapabilitiesXml(layers: string): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<!DOCTYPE WMT_MS_Capabilities SYSTEM "http://example.com/capabilities.dtd" [
  <!ELEMENT VendorSpecificCapabilities (YMD)>
  <!ELEMENT YMD (#PCDATA)>
]>
<WMT_MS_Capabilities version="1.0.0" updateSequence="0">
  <Service>
    <Name>GetMap</Name>
    <Title>Example</Title>
    <Keywords>bird roadrunner</Keywords>
    <OnlineResource>http://example.com/</OnlineResource>
    <Fees>none</Fees>
  </Service>
  <Capability>
    <Request>
      <Map><Format><SGI/><GIF/><JPEG/><PNG/><PNG8/><PNG24/><PNG32/><BMP/><TIFF/><GeoTIFF/><SVG/><WBMP/><PPM/></Format>${HTTP}</Map>
      <Capabilities><Format><WMS_XML/></Format>${HTTP}</Capabilities>
      <FeatureInfo><Format><MIME/><MIME/><GML.1/><XML/></Format>${HTTP}</FeatureInfo>
      <GetStyles><Format><XML/></Format>${HTTP}</GetStyles>
    </Request>
    <Exception><Format><BLANK/><INIMAGE/><WMS_XML/></Format></Exception>
    <VendorSpecificCapabilities><YMD queryable="true">a</YMD></VendorSpecificCapabilities>
    <UserDefinedSymbolization SupportSLD="1" UserLayer="0" UserStyle="1" RemoteWFS="0"/>
    <Layer queryable="1"><Title>World</Title><SRS>EPSG:4326 EPSG:3857</SRS>${layers}</Layer>
  </Capability>
</WMT_MS_Capabilities>`;
}
