import { WmsWorkerError } from "../error.js";

/** Until when one request waits: its deadline, or until the client aborts it. */
export class Limit {
  readonly #abort = new AbortController();
  readonly #reached: Promise<never>;
  readonly #timer: ReturnType<typeof setTimeout> | undefined;

  /** @param deadline - In milliseconds since 1970, as in the request. */
  constructor(client: AbortSignal, deadline: number | undefined) {
    const { signal } = this.#abort;
    this.#reached = new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
    // It can be reached while nothing is raced against it.
    this.#reached.catch(() => {});
    const stop = (): void => this.#abort.abort(client.reason);
    if (client.aborted) {
      stop();
    }
    client.addEventListener("abort", stop, { signal });
    this.#timer =
      deadline === undefined
        ? undefined
        : setTimeout(
            () => this.#abort.abort(new WmsWorkerError("Timeout", "Not done in time")),
            Math.max(0, deadline - performance.timeOrigin - performance.now()),
          );
  }

  /** `promise`, or a rejection when the limit is reached first. */
  race<T>(promise: Promise<T>): Promise<T> {
    return Promise.race([promise, this.#reached]);
  }

  get isReached(): boolean {
    return this.#abort.signal.aborted;
  }

  /** Ends the waiting before its time. */
  reach(reason: unknown): void {
    this.#abort.abort(reason);
  }

  end(): void {
    clearTimeout(this.#timer);
  }
}
