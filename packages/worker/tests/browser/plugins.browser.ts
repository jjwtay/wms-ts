import { buildCapabilities, parseCapabilities } from "@wms-ts/parser";
import { domParserAdapter } from "@xmlez/adapter-domparser";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { type ClientPlugin, WmsWorkerClient } from "../../src/index.js";
import { addSquare, BLUE, map, pixel, pluginUrl, RED, start } from "./helpers.js";
import type { FormsContract } from "./plugins/forms-contract.js";
import type { SquareContract } from "./plugins/square-contract.js";

describe("addLayer", () => {
  it("makes an instance of its own each time", async () => {
    const client = start();
    await addSquare(client, { name: "one", color: "#f00" });
    await addSquare(client, { name: "two", color: "#00f" });
    expect(await pixel((await client.getMap(map("one"))).image)).toEqual(RED);
    expect(await pixel((await client.getMap(map("two"))).image)).toEqual(BLUE);
  });

  it("refuses a name that is taken, and keeps the layer that has it", async () => {
    const client = start();
    await addSquare(client, { name: "one", color: "#f00" });
    await expect(addSquare(client, { name: "one", color: "#00f" })).rejects.toMatchObject({
      code: "DuplicateLayer",
      layer: "one",
    });
    expect(await pixel((await client.getMap(map("one"))).image)).toEqual(RED);
  });

  it("refuses a layer without a CRS", async () => {
    await expect(addSquare(start(), { name: "one", color: "#f00", crs: [] })).rejects.toMatchObject(
      { code: "InvalidLayer", layer: "one" },
    );
  });

  it.each(["missing", "no-default"])("says when a module is no plugin: %s", async (name) => {
    const url = pluginUrl(name);
    const error = await start()
      .addLayer({ url })
      .catch((reason: unknown) => reason);
    expect(error).toMatchObject({ code: "PluginNotLoaded" });
    expect(String(error)).toContain(url);
  });
});

const addForm = (client: WmsWorkerClient, form: string) =>
  client.addLayer<FormsContract>({
    url: `${pluginUrl("forms")}?form=${encodeURIComponent(form)}`,
    options: { name: "one" },
  });

describe("a plugin", () => {
  it.each([
    ["class", "one"],
    ["init", "one after init"],
    ["closure", "one"],
    ["async closure", "one"],
    ["function", "one"],
  ])("can be made in this form: %s", async (form, name) => {
    const client = start();
    await addForm(client, form);
    await client.getMap(map(name));
  });

  it("is not added when its init fails", async () => {
    const client = start();
    const error = await addForm(client, "init fails").catch((reason: unknown) => reason);
    expect(error).toMatchObject({ code: "PluginNotLoaded" });
    expect(String(error)).toContain("no data");
    expect((await client.getCapabilities()).Capability.Layer?.Layer ?? []).toEqual([]);
  });
});

describe("capabilities", () => {
  it("follow the layers, and can be written as XML", async () => {
    const client = start({ title: "My map" });
    const changed = vi.fn();
    client.on("capabilities", changed);
    const names = async () =>
      (await client.getCapabilities()).Capability.Layer?.Layer?.map((layer) => layer.Name) ?? [];
    expect(await names()).toEqual([]);
    const one = await addSquare(client, { name: "one", color: "#f00" });
    await addSquare(client, { name: "two", color: "#f00" });
    expect(await names()).toEqual(["one", "two"]);
    const before = await client.getCapabilities();
    await one.remove();
    expect(await names()).toEqual(["two"]);
    const after = await client.getCapabilities();
    expect(Number(after.updateSequence)).toBeGreaterThan(Number(before.updateSequence));
    expect(changed).toHaveBeenCalledTimes(3);
    expect(after.Service.Title).toBe("My map");
    const xml = buildCapabilities(after, domParserAdapter);
    expect(parseCapabilities(xml, domParserAdapter)).toEqual(after);
    await expect(client.getMap(map("one"))).rejects.toMatchObject({ code: "LayerNotDefined" });
  });

  it("follow the styles", async () => {
    const client = start();
    const one = await addSquare(client, { name: "one", color: "#f00" });
    const changed = vi.fn();
    client.on("capabilities", changed);
    const answer = await one.request({ type: "square:styles", styles: ["dusk"] });
    expectTypeOf(answer).toEqualTypeOf<{ readonly count: number }>();
    expect(answer).toEqual({ count: 1 });
    expect(changed).toHaveBeenCalledOnce();
    await client.getMap({ ...map("one"), styles: ["dusk"] });
    await expect(client.getMap({ ...map("one"), styles: ["day"] })).rejects.toMatchObject({
      code: "StyleNotDefined",
    });
  });
});

/** Is only compiled, and never called. */
const check = async (client: WmsWorkerClient): Promise<void> => {
  const one = await addSquare(client, { name: "one", color: "#f00" });
  expectTypeOf(one.send).parameter(0).toEqualTypeOf<SquareContract["messages"]>();
  // @ts-expect-error -- The contract has no such request.
  await one.request({ type: "square:nope" });
  // @ts-expect-error -- The request needs its styles.
  await one.request({ type: "square:styles" });
};

describe("messages", () => {
  it("go to every plugin, or to one", async () => {
    const client = start();
    const one = await addSquare(client, { name: "one", color: "#f00" });
    const two = await addSquare(client, { name: "two", color: "#f00" });
    client.send({ type: "camera:changed", height: 3 });
    one.send({ type: "square:color", color: "#00f" });
    expect(await one.request({ type: "square:heard" })).toMatchObject({
      heard: ["camera:changed", "square:color"],
    });
    expect(await two.request({ type: "square:heard" })).toMatchObject({
      heard: ["camera:changed"],
    });
    expect(await pixel((await client.getMap(map("one"))).image)).toEqual(BLUE);
  });

  it("of a plugin come to every listener, until it stops", async () => {
    const client = start();
    const one = await addSquare(client, { name: "one", color: "#f00" });
    const two = await addSquare(client, { name: "two", color: "#f00" });
    const [all, ofOne, ofTwo, outdated] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    const stop = client.on("message", all);
    one.on("message", (message) => {
      expectTypeOf(message).toEqualTypeOf<SquareContract["events"]>();
      ofOne(message);
    });
    two.on("message", ofTwo);
    client.on("outdated", outdated);
    one.send({ type: "square:color", color: "#00f" });
    await one.request({ type: "square:heard" });
    const message = { type: "square:colored", color: "#00f" };
    expect(all).toHaveBeenCalledExactlyOnceWith({ from: one, message });
    expect(ofOne).toHaveBeenCalledExactlyOnceWith(message);
    expect(ofTwo).not.toHaveBeenCalled();
    expect(outdated).toHaveBeenCalledExactlyOnceWith({
      layer: "one",
      crs: "EPSG:3857",
      bbox: [0, 0, 1, 1],
    });
    stop();
    await one.remove();
    expect(all).toHaveBeenCalledOnce();
    expect(ofOne).toHaveBeenLastCalledWith({ type: "square:disposed", color: "#00f" });
  });

  it("that fail are reported, and do not stop the server", async () => {
    const client = start();
    const one = await addSquare(client, { name: "one", color: "#f00" });
    const failed = vi.fn();
    client.on("error", failed);
    client.send({ type: "square:throw" });
    await expect(one.request({ type: "square:uncloneable" })).rejects.toMatchObject({
      code: "PluginFailed",
    });
    expect(failed).toHaveBeenCalledOnce();
    expect(failed.mock.calls[0]?.[0]).toMatchObject({ code: "PluginFailed" });
    expect(String(failed.mock.calls[0]?.[0])).toContain("bad message");
  });

  it("are checked against the contract of the plugin", () => {
    expect(check).toBeTypeOf("function");
  });
});

interface Square {
  readonly paint: (color: string) => void;
}
const square =
  (name: string): ClientPlugin<Square> =>
  async (client) => {
    const layer = await addSquare(client, { name, color: "#f00" });
    return { paint: (color) => layer.send({ type: "square:color", color }) };
  };

describe("use", () => {
  it("gives the client half of a plugin, with its worker half loaded", async () => {
    const client = start();
    const one = await client.use(square("one"));
    expectTypeOf(one).toEqualTypeOf<Square>();
    one.paint("#00f");
    expect(await pixel((await client.getMap(map("one"))).image)).toEqual(BLUE);
  });
});

describe("the worker", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("can be passed in", async () => {
    const worker = new Worker(new URL("../../src/server.ts", import.meta.url), { type: "module" });
    const client = start({ worker });
    await addSquare(client, { name: "red", color: "#f00" });
    expect(await pixel((await client.getMap(map("red"))).image)).toEqual(RED);
    worker.terminate();
  });

  it("that does not load fails every request", async () => {
    const worker = new Worker("/no-such-worker.js", { type: "module" });
    await expect(start({ worker }).getCapabilities()).rejects.toMatchObject({
      code: "WorkerFailed",
    });
  });

  it("answers nothing after close", async () => {
    const client = start();
    const pending = client.getCapabilities();
    client.close();
    await expect(pending).rejects.toMatchObject({ code: "Closed" });
    await expect(client.getCapabilities()).rejects.toMatchObject({ code: "Closed" });
  });

  it("needs OffscreenCanvas", () => {
    vi.stubGlobal("OffscreenCanvas", undefined);
    expect(() => new WmsWorkerClient()).toThrow("OffscreenCanvas");
  });
});
