/** Times one library on capabilities of 3000 layers, and prints a line of JSON. */
import { performance } from "node:perf_hooks";
import process from "node:process";

import { document130 } from "./documents.mjs";
import { LOADERS } from "./tools.mjs";

const GROUPS = 30;
const LAYERS_IN_GROUP = 100;
const MAX_RUNS = 9;
const MAX_TIME = 1500;

const layer = (name) =>
  `<Layer queryable="1"><Name>${name}</Name><Title>Layer ${name}</Title><Abstract>What layer ${name} shows, and where it comes from.</Abstract><KeywordList><Keyword>one</Keyword><Keyword>two</Keyword></KeywordList><CRS>EPSG:25832</CRS><EX_GeographicBoundingBox><westBoundLongitude>5</westBoundLongitude><eastBoundLongitude>15</eastBoundLongitude><southBoundLatitude>47</southBoundLatitude><northBoundLatitude>55</northBoundLatitude></EX_GeographicBoundingBox><BoundingBox CRS="EPSG:25832" minx="1" miny="2" maxx="3" maxy="4"/><Style><Name>s${name}</Name><Title>A style</Title><LegendURL width="20" height="20"><Format>image/png</Format><OnlineResource xmlns:xlink="http://www.w3.org/1999/xlink" xlink:type="simple" xlink:href="https://example.com/legend?layer=${name}"/></LegendURL></Style></Layer>`;
const group = (index) =>
  `<Layer><Title>Group ${index}</Title>${Array.from({ length: LAYERS_IN_GROUP }, (_, item) => layer(`l${index}_${item}`)).join("")}</Layer>`;
const xml = document130(
  `<Layer><Title>All</Title><CRS>EPSG:3857</CRS><CRS>EPSG:4326</CRS>${Array.from({ length: GROUPS }, (_, index) => group(index)).join("")}</Layer>`,
);

const tool = process.argv[2];
const { log } = console;
Object.assign(console, { log() {}, warn() {} });
const { capabilities, names } = await LOADERS[tool]();
const read = names ?? (async (text) => (await capabilities(text)).layers.map(({ name }) => name));
const times = [];
let found;
const begin = performance.now();
while (times.length < 3 || (times.length < MAX_RUNS && performance.now() - begin < MAX_TIME)) {
  const start = performance.now();
  const all = await read(xml);
  times.push(performance.now() - start);
  // Some give a group without a name an empty one.
  found = all.filter(Boolean).length;
}
times.sort((a, b) => a - b);
log(
  JSON.stringify({
    megabytes: Number((xml.length / 1e6).toFixed(1)),
    isComplete: found === GROUPS * LAYERS_IN_GROUP,
    runs: times.length,
    medianMs: Math.round(times[Math.floor(times.length / 2)]),
    bestMs: Math.round(times[0]),
  }),
);
process.exit(0);
