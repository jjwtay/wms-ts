/** Checks of what a server would answer with an exception, or with a map of something else. */

/** `value`, when it is a whole number of at least `min` and at most `max`. */
export function whole(
  name: string,
  value: number,
  min: number,
  max: number = Number.MAX_SAFE_INTEGER,
): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? `from ${min}` : `from ${min} to ${max}`;
    throw new RangeError(`${name} has to be a whole number ${range}, got ${value}`);
  }
  return value;
}

/** `items`, when there are any. */
export function notEmpty<T>(name: string, items: readonly T[]): readonly T[] {
  if (items.length === 0) {
    throw new RangeError(`${name} has to have at least one item`);
  }
  return items;
}
