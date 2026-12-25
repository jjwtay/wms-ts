/** The documents of the cases. */

const XLINK = 'xmlns:xlink="http://www.w3.org/1999/xlink"';
const link = (href) => `<OnlineResource ${XLINK} xlink:type="simple" xlink:href="${href}"/>`;
const operation = (name, formats) =>
  `<${name}>${formats.map((format) => `<Format>${format}</Format>`).join("")}<DCPType><HTTP><Get>${link(`https://example.com/wms?map=a&amp;op=${name}&amp;`)}</Get></HTTP></DCPType></${name}>`;

export const document130 = (layers, title = "A server") =>
  `<?xml version="1.0" encoding="UTF-8"?><WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms" xmlns:sld="http://www.opengis.net/sld"><Service><Name>WMS</Name><Title>${title}</Title>${link("https://example.com/")}</Service><Capability><Request>${operation("GetCapabilities", ["text/xml"])}${operation("GetMap", ["image/png", "image/jpeg"])}${operation("GetFeatureInfo", ["text/html", "application/vnd.ogc.gml"])}${operation("sld:GetLegendGraphic", ["image/png"])}</Request><Exception><Format>XML</Format></Exception>${layers}</Capability></WMS_Capabilities>`;

const style = (name) =>
  `<Style><Name>${name}</Name><Title>${name}</Title><LegendURL width="20" height="20"><Format>image/png</Format>${link(`https://example.com/legend?a=1&amp;s=${name}`)}</LegendURL></Style>`;
const geographic = (west, south, east, north) =>
  `<EX_GeographicBoundingBox><westBoundLongitude>${west}</westBoundLongitude><eastBoundLongitude>${east}</eastBoundLongitude><southBoundLatitude>${south}</southBoundLatitude><northBoundLatitude>${north}</northBoundLatitude></EX_GeographicBoundingBox>`;
const box = (crs, ...edges) =>
  `<BoundingBox CRS="${crs}" minx="${edges[0]}" miny="${edges[1]}" maxx="${edges[2]}" maxy="${edges[3]}"/>`;
const time = (initial, extent) =>
  `<Dimension name="time" units="ISO8601" default="${initial}">${extent}</Dimension>`;

/** `child` has nothing of its own, and `own` has its own of everything. */
export const TREE = document130(
  `<Layer queryable="1"><Title>All</Title><CRS>EPSG:3857</CRS><CRS>EPSG:4326</CRS>${geographic(5, 47, 15, 55)}${box("EPSG:3857", 1, 2, 3, 4)}${box("EPSG:4326", 47, 5, 55, 15)}${time("2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z/2024-01-02T00:00:00Z/PT1H")}${style("shared")}<MaxScaleDenominator>50000</MaxScaleDenominator>` +
    `<Layer><Name>child</Name><Title>Rivers &amp; lakes</Title></Layer>` +
    `<Layer queryable="0"><Name>own</Name><Title><![CDATA[Own <things>]]></Title><CRS>EPSG:25832</CRS>${geographic(6, 48, 7, 49)}${box("EPSG:3857", 5, 6, 7, 8)}${time("2020-01-01T00:00:00Z", "2020-01-01T00:00:00Z")}${style("special")}<MaxScaleDenominator>10000</MaxScaleDenominator></Layer>` +
    `<Layer><Name>007</Name><Title>Numbered</Title></Layer></Layer>`,
);

/** `child` has a list of times. */
export const TIMES = TREE.replace(
  "2024-01-01T00:00:00Z/2024-01-02T00:00:00Z/PT1H",
  "2024-01-01T00:00:00Z,2024-01-02T00:00:00Z,2024-02-01T00:00:00Z",
);

/** `child` has a list of elevations. */
export const ELEVATIONS = TREE.replace(
  "<Style><Name>shared<",
  '<Dimension name="elevation" units="CRS:88" default="0">0,100,250.5</Dimension>$&',
);

/** The same, with a prefix for the elements of WMS. */
export const PREFIXED = TREE.replaceAll(/<(\/?)(?![/?!]|sld:)/g, "<$1wms:").replace(
  "xmlns=",
  "xmlns:wms=",
);

/** One layer without the title that WMS requires, before one that is whole. */
export const INVALID = document130(
  `<Layer><Title>All</Title><CRS>EPSG:3857</CRS><Layer><Name>bad</Name></Layer><Layer><Name>good</Name><Title>Good</Title></Layer></Layer>`,
);

export const OLD = `<?xml version="1.0"?><WMT_MS_Capabilities version="1.1.1"><Service><Name>OGC:WMS</Name><Title>Old</Title>${link("https://example.com/")}</Service><Capability><Request>${operation("GetCapabilities", ["application/vnd.ogc.wms_xml"])}${operation("GetMap", ["image/png"])}</Request><Exception><Format>application/vnd.ogc.se_xml</Format></Exception><Layer><Title>All</Title><SRS>EPSG:4326</SRS><Layer><Name>roads</Name><Title>Roads</Title></Layer></Layer></Capability></WMT_MS_Capabilities>`;

const oldBox = (srs, ...edges) => box(srs, ...edges).replace("CRS=", "SRS=");

/** The version 1.1.1 of `TREE`, with all codes in one `SRS`, and the `Post` of GetMap first. */
export const OLD_TREE = OLD.replace(
  /(<GetMap>.*?<HTTP>)/,
  `$1<Post>${link("https://example.com/post")}</Post>`,
).replace(
  /<Layer>.*<\/Layer>/,
  `<Layer queryable="1"><Title>All</Title><SRS>EPSG:3857 EPSG:4326</SRS><LatLonBoundingBox minx="5" miny="47" maxx="15" maxy="55"/>${oldBox("EPSG:4326", 5, 47, 15, 55)}<Dimension name="time" units="ISO8601"/><Extent name="time" default="2024-01-02T00:00:00Z">2024-01-01T00:00:00Z/2024-01-02T00:00:00Z/PT1H</Extent>` +
    `<Layer><Name>child</Name><Title>Child</Title></Layer>` +
    `<Layer queryable="0"><Name>own</Name><Title>Own</Title><SRS>EPSG:25832</SRS><LatLonBoundingBox minx="6" miny="48" maxx="7" maxy="49"/><Extent name="time" default="2020-01-01T00:00:00Z">2020-01-01T00:00:00Z</Extent></Layer></Layer>`,
);

const oldestOperation = (name, formats) =>
  `<${name}><Format>${formats}</Format><DCPType><HTTP><Get onlineResource="https://example.com/wms?map=a&amp;op=${name}&amp;"/></HTTP></DCPType></${name}>`;

/** WMS 1.0.0, which has other names for the operations, and the formats as elements. */
export const OLDEST = `<?xml version="1.0"?><WMT_MS_Capabilities version="1.0.0"><Service><Name>GetMap</Name><Title>Oldest</Title><OnlineResource>https://example.com/</OnlineResource></Service><Capability><Request>${oldestOperation("Map", "<PNG/><JPEG/>")}${oldestOperation("Capabilities", "<WMS_XML/>")}${oldestOperation("FeatureInfo", "<MIME/><GML.1/>")}</Request><Exception><Format><WMS_XML/></Format></Exception><Layer queryable="1"><Title>All</Title><SRS>EPSG:3857 EPSG:4326</SRS><LatLonBoundingBox minx="5" miny="47" maxx="15" maxy="55"/><Layer><Name>roads</Name><Title>Roads</Title></Layer></Layer></Capability></WMT_MS_Capabilities>`;

export const EXCEPTION = `<?xml version="1.0"?><ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"><ServiceException code="LayerNotDefined">No layer x</ServiceException></ServiceExceptionReport>`;
export const EXCEPTION_WITHOUT_CODE = EXCEPTION.replace(' code="LayerNotDefined"', "");
export const OLD_EXCEPTION = `<?xml version="1.0"?><ServiceExceptionReport version="1.1.1"><ServiceException code="LayerNotDefined">No layer x</ServiceException></ServiceExceptionReport>`;
export const OLDEST_EXCEPTION = `<?xml version="1.0"?><WMTException version="1.0.0">No layer x</WMTException>`;
export const TWO_EXCEPTIONS = EXCEPTION.replace(
  "</ServiceExceptionReport>",
  "<ServiceException>Try later</ServiceException></ServiceExceptionReport>",
);
export const HTML =
  "<!DOCTYPE html><html><head><title>502</title></head><body>Bad gateway</body></html>";

/** An answer to DescribeLayer, as SLD 1.1.0 has it. */
export const DESCRIPTION = `<?xml version="1.0"?><DescribeLayerResponse xmlns="http://www.opengis.net/sld" xmlns:se="http://www.opengis.net/se" xmlns:t="http://example.com/t" ${XLINK}><Version>1.1.0</Version><LayerDescription><owsType>wfs</owsType><se:OnlineResource xlink:type="simple" xlink:href="https://example.com/wfs?"/><TypeName><se:FeatureTypeName>t:a</se:FeatureTypeName></TypeName></LayerDescription></DescribeLayerResponse>`;

// Feature info ---------------------------------------------------------------

const GML = 'xmlns:gml="http://www.opengis.net/gml"';
const bounds =
  '<gml:boundedBy><gml:Box srsName="EPSG:3857"><gml:coordinates>1,2 1,2</gml:coordinates></gml:Box></gml:boundedBy>';
const mapServer = (layer, ...features) =>
  `<${layer}_layer><gml:name>${layer}</gml:name>${features.map((content) => `<${layer}_feature>${bounds}${content}</${layer}_feature>`).join("")}</${layer}_layer>`;
const msDocument = (content) =>
  `<?xml version="1.0" encoding="UTF-8"?><msGMLOutput ${GML} ${XLINK} xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">${content}</msGMLOutput>`;

export const MAPSERVER = msDocument(
  mapServer("cities", "<NAME>A</NAME>", "<NAME>B</NAME>", "<NAME>C</NAME>"),
);
export const MAPSERVER_LAYERS = msDocument(
  mapServer("cities", "<NAME>A</NAME>") + mapServer("roads", "<NAME>R1</NAME>", "<NAME>R2</NAME>"),
);
export const MAPSERVER_POINT = msDocument(
  mapServer(
    "cities",
    '<geom><gml:Point srsName="EPSG:3857"><gml:coordinates>1,2</gml:coordinates></gml:Point></geom><NAME>A</NAME>',
  ),
);
export const MAPSERVER_EMPTY = msDocument("");

const collection = (gml, member, geometry) =>
  `<?xml version="1.0" encoding="UTF-8"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs" xmlns:gml="${gml}" xmlns:topp="http://www.openplans.org/topp"><gml:${member}>${geometry}</gml:${member}></wfs:FeatureCollection>`;
export const GEOSERVER_2 = collection(
  "http://www.opengis.net/gml",
  "featureMember",
  '<topp:states fid="states.1"><topp:the_geom><gml:Point srsName="http://www.opengis.net/gml/srs/epsg.xml#3857"><gml:coordinates decimal="." cs="," ts=" ">1,2</gml:coordinates></gml:Point></topp:the_geom><topp:NAME>A</topp:NAME></topp:states>',
);
export const GEOSERVER_31 = collection(
  "http://www.opengis.net/gml",
  "featureMembers",
  '<topp:states gml:id="states.1"><topp:the_geom><gml:Point srsName="urn:x-ogc:def:crs:EPSG:3857"><gml:pos>1 2</gml:pos></gml:Point></topp:the_geom><topp:NAME>A</topp:NAME></topp:states><topp:states gml:id="states.2"><topp:NAME>B</topp:NAME></topp:states>',
);
export const MAPSERVER_32 = collection(
  "http://www.opengis.net/gml/3.2",
  "featureMember",
  '<topp:states gml:id="states.1"><topp:the_geom><gml:Point gml:id="p1" srsName="urn:ogc:def:crs:EPSG::3857"><gml:pos>1 2</gml:pos></gml:Point></topp:the_geom><topp:NAME>A</topp:NAME></topp:states>',
);
/** What ArcGIS Server gives as `text/xml`. */
export const ARCGIS =
  '<?xml version="1.0" encoding="UTF-8"?><FeatureInfoResponse xmlns="http://www.esri.com/wms" xmlns:esri_wms="http://www.esri.com/wms"><FIELDS NAME="A" OBJECTID="1"/><FIELDS NAME="B" OBJECTID="2"/></FeatureInfoResponse>';
