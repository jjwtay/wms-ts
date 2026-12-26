import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { WmsWorkerError } from "../../src/index.js";
import { addSquare, BLUE, CLEAR, map, pixel, RED, start, WHITE } from "./helpers.js";

describe("getMap", () => {
  it("draws a layer of a plugin in a worker", async () => {
    const client = start();
    await addSquare(client, { name: "red", color: "#f00" });
    const { image, failed } = await client.getMap(map("red"));
    expectTypeOf(image).toEqualTypeOf<ImageBitmap>();
    expect([image.width, image.height]).toEqual([10, 10]);
    expect(await pixel(image)).toEqual(RED);
    expect(failed).toEqual([]);
  });

  it("draws the first layer at the bottom", async () => {
    const client = start();
    await addSquare(client, { name: "red", color: "#f00" });
    await addSquare(client, { name: "blue", color: "#00f", half: true });
    const { image } = await client.getMap(map("red", "blue"));
    expect(await pixel(image, 1, 1)).toEqual(BLUE);
    expect(await pixel(image, 1, 8)).toEqual(RED);
    expect(await pixel((await client.getMap(map("blue", "red"))).image)).toEqual(RED);
  });

  it("is transparent, unless it is asked for a background", async () => {
    const client = start();
    await addSquare(client, { name: "blue", color: "#00f", half: true });
    const below = async (more: object) =>
      pixel((await client.getMap({ ...map("blue"), ...more })).image, 1, 8);
    expect(await below({})).toEqual(CLEAR);
    expect(await below({ transparent: false })).toEqual(WHITE);
    expect(await below({ bgcolor: "0xFF0000" })).toEqual(RED);
    expect(await below({ bgcolor: "#FF0000" })).toEqual(RED);
    expect(await below({ bgcolor: "#FF0000", transparent: true })).toEqual(CLEAR);
  });

  it("flips the image, and draws a style", async () => {
    const client = start();
    await addSquare(client, { name: "blue", color: "#00f", half: true });
    const { image } = await client.getMap({ ...map("blue"), flipY: true });
    expect(await pixel(image, 1, 8)).toEqual(BLUE);
    expect(await pixel(image, 1, 1)).toEqual(CLEAR);
    const night = await client.getMap({ ...map("blue"), styles: ["night"] });
    expect(await pixel(night.image)).toEqual([0, 0, 0, 255]);
  });

  it("gives a Blob in the format asked for", async () => {
    const client = start();
    await addSquare(client, { name: "red", color: "#f00" });
    const { image } = await client.getMap({ ...map("red"), format: "image/png" });
    expectTypeOf(image).toEqualTypeOf<Blob>();
    expect(image.type).toBe("image/png");
    expect(await pixel(image)).toEqual(RED);
    await expect(client.getMap({ ...map("red"), format: "image/nope" })).rejects.toMatchObject({
      code: "InvalidFormat",
    });
  });

  it("has the errors of WMS, whatever onLayerError is", async () => {
    const client = start({ onLayerError: "draw-rest" });
    await addSquare(client, { name: "red", color: "#f00" });
    await expect(client.getMap(map("red", "green"))).rejects.toMatchObject({
      name: "WmsWorkerError",
      code: "LayerNotDefined",
      layer: "green",
    });
    await expect(client.getMap({ ...map("red"), styles: ["dusk"] })).rejects.toMatchObject({
      code: "StyleNotDefined",
      layer: "red",
    });
    await expect(client.getMap({ ...map("red"), crs: "EPSG:4326" })).rejects.toMatchObject({
      code: "InvalidCRS",
      layer: "red",
    });
  });

  it.each([
    { width: 0 },
    { height: 1.5 },
    { pixelRatio: 0 },
    { layers: [] },
    { styles: ["day", "day"] },
    { bbox: [1, 0, 1, 1] as const },
    { bgcolor: "red" },
    { timeoutMs: -1 },
  ])("rejects %o without asking the worker", async (more) => {
    await expect(start().getMap({ ...map("red"), ...more })).rejects.toBeInstanceOf(RangeError);
  });
});

describe("a layer that fails", () => {
  it.each(["throw", "wrong size"] as const)(
    "fails the whole map by default: %s",
    async (behavior) => {
      const client = start();
      await addSquare(client, { name: "red", color: "#f00" });
      await addSquare(client, { name: "bad", color: "#f00", behavior });
      const error = await client.getMap(map("red", "bad")).catch((reason: unknown) => reason);
      expect(error).toBeInstanceOf(WmsWorkerError);
      expect(error).toMatchObject({ code: "PluginFailed", layer: "bad" });
      // The server goes on.
      expect(await pixel((await client.getMap(map("red"))).image)).toEqual(RED);
    },
  );

  it("is left out and reported with draw-rest", async () => {
    const client = start({ onLayerError: "draw-rest" });
    await addSquare(client, { name: "red", color: "#f00" });
    await addSquare(client, { name: "bad", color: "#00f", behavior: "throw" });
    const { image, failed } = await client.getMap(map("red", "bad"));
    expect(await pixel(image)).toEqual(RED);
    expect(failed).toHaveLength(1);
    expect(failed[0]).toBeInstanceOf(WmsWorkerError);
    expect(failed[0]).toMatchObject({ code: "PluginFailed", layer: "bad" });
    expect(failed[0]?.message).toContain("no ink");
  });
});

describe("time limits", () => {
  it("fail on time, even when the worker is busy", async () => {
    const client = start({ timeoutMs: 50 });
    await addSquare(client, { name: "busy", color: "#f00", behavior: "busy" });
    const before = performance.now();
    await expect(client.getMap(map("busy"))).rejects.toMatchObject({ code: "Timeout" });
    expect(performance.now() - before).toBeLessThan(300);
  });

  it("can be set for one request", async () => {
    const client = start({ timeoutMs: 1 });
    await addSquare(client, { name: "busy", color: "#f00", behavior: "busy" });
    const { image } = await client.getMap({ ...map("busy"), timeoutMs: 10_000 });
    expect(await pixel(image)).toEqual(RED);
  });

  it("leave out what is not ready with draw-rest, and abort it", async () => {
    const client = start({ onLayerError: "draw-rest", timeoutMs: 100 });
    await addSquare(client, { name: "red", color: "#f00" });
    const slow = await addSquare(client, { name: "slow", color: "#00f", behavior: "hang" });
    const { image, failed } = await client.getMap(map("red", "slow"));
    expect(await pixel(image)).toEqual(RED);
    expect(failed).toMatchObject([{ code: "Timeout", layer: "slow" }]);
    expect(await slow.request({ type: "square:heard" })).toMatchObject({ aborted: 1 });
  });
});

describe("aborting", () => {
  it("rejects with the reason, and stops a plugin that yields", async () => {
    const client = start();
    const slow = await addSquare(client, { name: "slow", color: "#f00", behavior: "chunks" });
    const abort = new AbortController();
    const drawing = client.getMap({ ...map("slow"), signal: abort.signal });
    setTimeout(() => abort.abort(new Error("moved on")), 50);
    await expect(drawing).rejects.toThrow("moved on");
    // The plugin notices after the chunk that it is in. The whole draw would take 2 seconds.
    await vi.waitFor(
      async () => {
        expect(await slow.request({ type: "square:heard" })).toMatchObject({ aborted: 1 });
      },
      { timeout: 500, interval: 10 },
    );
  });

  it("rejects at once when it was aborted before", async () => {
    const signal = AbortSignal.abort(new Error("too late"));
    await expect(start().getMap({ ...map("red"), signal })).rejects.toThrow("too late");
  });
});
