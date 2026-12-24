import { beforeAll, describe, expect, it } from "vitest";

import { type ApiPackage, renderApiPage } from "../scripts/api.ts";
import { exportOf, extractSample, REPOSITORY } from "./sample.ts";

let sample: ApiPackage;
let page: string;

beforeAll(() => {
  sample = extractSample();
  page = renderApiPage(sample, [sample], { repository: REPOSITORY });
}, 60_000);

describe("renderApiPage", () => {
  it("starts with the package and its description", () => {
    expect(
      page.startsWith("# @example/sample\n\nA sample package for the API reference tests.\n"),
    ).toBe(true);
  });

  it("groups exports by kind under headings VitePress slugs as links do", () => {
    const headings = page.split("\n").filter((line) => line.startsWith("#"));
    expect(headings).toEqual([
      "# @example/sample",
      "## Functions",
      "### add",
      "### greet",
      "## Classes",
      "### SampleError",
      "## Constants",
      "### DEFAULT_GREETING",
      "## Interfaces",
      "### Options",
      "### Tagged",
      "### Undocumented",
      "## Types",
      "### Shape",
    ]);
  });

  it("shows signatures, parameters, returns and examples", () => {
    expect(page).toContain("```ts\nfunction add(a: number, b: number): number\n```");
    expect(page).toContain("| `a` | The first number. |");
    expect(page).toContain("**Returns:** Their sum.");
    expect(page).toContain("```ts\nadd(1, 2); // 3\n```");
  });

  it("turns {@link} into links to the export", () => {
    expect(page).toContain(
      "Greets someone, with [`DEFAULT_GREETING`](#DEFAULT_GREETING) unless `options` say otherwise.",
    );
    expect(page).toContain("**See also:** [`add`](#add)");
    expect(page).toContain("The greeting used when [`Options.greeting`](#Options) is not given.");
  });

  it("links to exports of other packages, and leaves unknown names as code", () => {
    const other: ApiPackage = { ...sample, name: "@example/other", slug: "other", exports: [] };
    const linked = renderApiPage(
      {
        ...other,
        exports: [
          {
            ...exportOf(sample, "add"),
            doc: { summary: "Calls {@link add} and {@link Missing}.", tags: [] },
          },
        ],
      },
      [sample, other],
      { repository: REPOSITORY },
    );
    expect(linked).toContain("Calls [`add`](/api/sample#add) and `Missing`.");
  });

  it("marks deprecations, defaults and sources", () => {
    expect(page).toContain("::: warning Deprecated\nUse a template literal.\n:::");
    expect(page).toContain(
      '- `readonly greeting?: string`: The word to greet with. Default: `"Hello"`.',
    );
    expect(page).toContain("- `readonly loud?: boolean`");
    expect(page).toContain(
      `[Source](${REPOSITORY}/blob/main/docs/tests/fixtures/sample/src/internal/functions.ts#L17)`,
    );
  });
});
