/**
 * Is thrown when a box is to be written in a coordinate reference system whose
 * axis order is not known. With the wrong order, a server draws another place, or
 * nothing, so it is not guessed: pass it as `axisOrder`.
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
