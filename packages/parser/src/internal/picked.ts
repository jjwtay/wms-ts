/** The properties `names` that `object` has. */
export function picked<T extends object>(object: T, names: readonly (keyof T)[]): Partial<T> {
  const result: Partial<T> = {};
  for (const name of names) {
    if (object[name] !== undefined) {
      result[name] = object[name];
    }
  }
  return result;
}
