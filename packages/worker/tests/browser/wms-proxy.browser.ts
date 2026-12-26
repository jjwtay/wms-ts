import { describe, expect, it } from "vitest";

import { addSquare, BLUE, map, pixel, RED, start } from "./helpers.js";

/** Not written in one go, because Vite would replace a URL that it recognizes. */
const here = import.meta.url;
const url = new URL("../../examples/wms-proxy.ts", here).href;
const server = new URL("/fake-wms", here).href;

describe("the example of a proxy", () => {
  it("has the layers of the server, beside those of other plugins", async () => {
    const client = start();
    await client.addLayer({ url, options: { url: server, prefix: "far:" } });
    await addSquare(client, { name: "near", color: "#00f", half: true, crs: ["EPSG:4326"] });
    const [far, near] = (await client.getCapabilities()).Capability.Layer?.Layer ?? [];
    expect(far?.Layer?.map(({ Name }) => Name)).toEqual(["far:roads", "far:broken"]);
    expect(near?.Name).toBe("near");
    const { image } = await client.getMap({
      ...map("far:roads", "near"),
      styles: ["red", ""],
      crs: "EPSG:4326",
      bbox: [-10, 40, 5, 50],
    });
    expect(await pixel(image, 1, 1)).toEqual(BLUE);
    expect(await pixel(image, 1, 8)).toEqual(RED);
  });

  it("gives the error of the server", async () => {
    const client = start();
    await client.addLayer({ url, options: { url: server } });
    await expect(client.getMap(map("broken"))).rejects.toMatchObject({
      code: "PluginFailed",
      message: expect.stringContaining("out of order"),
    });
  });
});
