/**
 * Run from a package directory by its `prepack` and `postpack` scripts.
 *
 * Every entry point in a package's `exports` has an `@wms-ts/source` condition
 * pointing at its TypeScript source, so that tests and type-checking in this
 * repository never depend on a prior build. Published packages contain only
 * `dist`, so `strip` removes the condition from `package.json` before it is
 * packed, and `restore` puts it back afterwards.
 */
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";

const CONDITION = "@wms-ts/source";
const MANIFEST = "package.json";

type Json = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The source of an entry point built to `./dist/<name>.js`: `./src/<name>.ts`. */
function sourceOf(subpath: string, conditions: Json): string {
  const built = conditions["import"];
  const name = typeof built === "string" ? /^\.\/dist\/(.+)\.js$/.exec(built)?.[1] : undefined;
  if (name === undefined) {
    throw new Error(`${MANIFEST} export "${subpath}" has an import that is not under ./dist`);
  }
  return `./src/${name}.ts`;
}

/** `manifest` with the condition removed from, or put first in, each of its exports. */
export function withSourceCondition(manifest: Json, mode: "strip" | "restore"): Json {
  const exports = manifest["exports"];
  if (!isRecord(exports)) {
    throw new Error(`${MANIFEST} has no exports`);
  }
  const entries = Object.entries(exports).map(([subpath, entry]) => {
    if (!isRecord(entry)) {
      throw new Error(`${MANIFEST} export "${subpath}" has no conditions`);
    }
    const { [CONDITION]: _removed, ...conditions } = entry;
    const restored = { [CONDITION]: sourceOf(subpath, conditions), ...conditions };
    return [subpath, mode === "strip" ? conditions : restored] as const;
  });
  return { ...manifest, exports: Object.fromEntries(entries) };
}

async function main(mode: string | undefined): Promise<void> {
  if (mode !== "strip" && mode !== "restore") {
    throw new Error("Usage: source-condition.ts strip|restore");
  }
  const manifest: unknown = JSON.parse(await readFile(MANIFEST, "utf8"));
  if (!isRecord(manifest)) {
    throw new Error(`${MANIFEST} is not an object`);
  }
  await writeFile(MANIFEST, `${JSON.stringify(withSourceCondition(manifest, mode), null, 2)}\n`);
}

if (process.argv[1] === import.meta.filename) {
  await main(process.argv[2]);
}
