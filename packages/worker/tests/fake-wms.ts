/** A WMS server for the tests of the proxy, as a part of the server of Vite. */
import { crc32, deflateSync } from "node:zlib";

import type { Plugin } from "vite";

const PATH = "/fake-wms";

const capabilities = (url: string): string => `<?xml version="1.0"?>
<WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms" xmlns:xlink="http://www.w3.org/1999/xlink">
  <Service><Name>WMS</Name><Title>Fake</Title><OnlineResource xlink:href="${url}"/></Service>
  <Capability>
    <Request>
      <GetCapabilities><Format>text/xml</Format><DCPType><HTTP><Get><OnlineResource xlink:href="${url}"/></Get></HTTP></DCPType></GetCapabilities>
      <GetMap><Format>image/png</Format><DCPType><HTTP><Get><OnlineResource xlink:href="${url}"/></Get></HTTP></DCPType></GetMap>
      <GetFeatureInfo><Format>text/plain</Format><Format>text/xml</Format><DCPType><HTTP><Get><OnlineResource xlink:href="${url}"/></Get></HTTP></DCPType></GetFeatureInfo>
    </Request>
    <Exception><Format>XML</Format></Exception>
    <Layer>
      <Title>All</Title><CRS>EPSG:3857</CRS><CRS>EPSG:4326</CRS>
      <Layer queryable="1"><Name>roads</Name><Title>Roads</Title><Style><Name>red</Name><Title>Red</Title></Style></Layer>
      <Layer queryable="1"><Name>broken</Name><Title>Broken</Title></Layer>
    </Layer>
  </Capability>
</WMS_Capabilities>`;

const exception = `<?xml version="1.0"?>
<ServiceExceptionReport version="1.3.0" xmlns="http://www.opengis.net/ogc"><ServiceException>out of order</ServiceException></ServiceExceptionReport>`;

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

/** A PNG with one color. */
function png(width: number, height: number, color: readonly number[]): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = [0, ...Array.from({ length: width }, () => color).flat()];
  const rows = Buffer.from(Array.from({ length: height }, () => row).flat());
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export function fakeWms(): Plugin {
  return {
    name: "fake-wms",
    configureServer(server) {
      server.middlewares.use(PATH, (request, response) => {
        const base = `http://${request.headers.host}${PATH}`;
        const query = new URL(request.url ?? "", base).searchParams;
        const send = (type: string, body: string | Buffer): void => {
          response.setHeader("content-type", type);
          response.end(body);
        };
        if (query.get("REQUEST") === "GetCapabilities") {
          send("text/xml", capabilities(base));
        } else if (query.get("REQUEST") === "GetFeatureInfo" && query.get("LAYERS") === "roads") {
          const names = ["QUERY_LAYERS", "INFO_FORMAT", "I", "J", "FEATURE_COUNT", "BBOX"];
          send("text/plain", names.map((name) => query.get(name)).join(" "));
        } else if (query.get("LAYERS") === "roads") {
          // Red only for the style and the box, latitude first, that the test asks for.
          const right = query.get("STYLES") === "red" && query.get("BBOX") === "40,-10,50,5";
          const size = [Number(query.get("WIDTH")), Number(query.get("HEIGHT"))] as const;
          send("image/png", png(...size, right ? [255, 0, 0] : [0, 255, 0]));
        } else {
          send("text/xml", exception);
        }
      });
    },
  };
}
