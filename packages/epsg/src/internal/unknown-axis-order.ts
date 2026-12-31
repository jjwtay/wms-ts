/**
 * Is thrown when a box is to be written in a coordinate reference system whose axis order
 * {@link axisOrderOf} does not know. With the wrong order, a server looks in another place,
 * so it is not guessed: pass it as `axisOrder`.
 *
 * `@wms-ts/epsg` has it for the packages that write requests, such as `@wms-ts/request`, so
 * that `instanceof` finds the errors of each. Its own functions do not throw it.
 */
export class UnknownAxisOrderError extends Error {
  override readonly name = "UnknownAxisOrderError";
  /** The coordinate reference system. */
  readonly crs: string;

  /** @param crs - The coordinate reference system. */
  constructor(crs: string) {
    super(`The axis order of "${crs}" is not known: pass it as axisOrder`);
    this.crs = crs;
  }
}
