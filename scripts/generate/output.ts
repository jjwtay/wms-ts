/** Writes a generated module, or with `check` only compares it with what is on disk. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

async function readIfExists(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return undefined;
  }
}

/**
 * Brings `file` up to date with `code`, or with `check` leaves it alone.
 * Returns whether the file was already up to date.
 */
export async function emit(file: string, code: string, check: boolean): Promise<boolean> {
  if ((await readIfExists(file)) === code) {
    return true;
  }
  if (!check) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, code);
  }
  return false;
}
