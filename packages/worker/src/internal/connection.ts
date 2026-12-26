/** The main thread's end of the worker: matches answers to what was asked. */
import { fromData, messageOf, WmsWorkerError } from "./error.js";
import type { CacheConfig, Call, ServerEvent, ToClient, ToServer } from "./protocol.js";

interface Pending {
  readonly resolve: (value: unknown) => void;
  readonly reject: (reason: unknown) => void;
}

export interface CallLimits {
  readonly signal?: AbortSignal | undefined;
  /** When to give up without waiting for the worker, in milliseconds from now. */
  readonly timeoutMs?: number | undefined;
}

/** Frees the image of an answer that nobody waits for any more. */
function discard(value: unknown): void {
  if (typeof value === "object" && value !== null && "image" in value) {
    const { image } = value;
    if (image instanceof ImageBitmap) {
      image.close();
    }
  }
}

export class Connection {
  readonly #worker: Worker;
  readonly #onEvent: (event: ServerEvent) => void;
  readonly #pending = new Map<number, Pending>();
  readonly #listening = new AbortController();
  #nextId = 1;
  #ready = false;
  /** Why nothing can be asked any more. */
  #ended: WmsWorkerError | undefined;

  constructor(
    worker: Worker,
    start: { readonly title: string; readonly cache: CacheConfig },
    onEvent: (event: ServerEvent) => void,
  ) {
    this.#worker = worker;
    this.#onEvent = onEvent;
    const { signal } = this.#listening;
    worker.addEventListener("message", ({ data }: MessageEvent<ToClient>) => this.#receive(data), {
      signal,
    });
    worker.addEventListener("error", (event) => this.#fail(event), { signal });
    this.post({ kind: "start", ...start });
  }

  post(message: ToServer): void {
    if (this.#ended === undefined) {
      this.#worker.postMessage(message, []);
    }
  }

  /** Resolves with what the server answers. The caller knows what that is for its `call`. */
  async call(call: Call, { signal, timeoutMs }: CallLimits = {}): Promise<unknown> {
    signal?.throwIfAborted();
    if (this.#ended !== undefined) {
      throw this.#ended;
    }
    const id = this.#nextId;
    this.#nextId += 1;
    const answer = new Promise<unknown>((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
    });
    const giveUp = (reason: unknown): void => {
      this.post({ kind: "abort", id });
      this.#pending.get(id)?.reject(reason);
    };
    const onAbort = (): void => giveUp(signal?.reason);
    signal?.addEventListener("abort", onAbort);
    const timer =
      timeoutMs === undefined
        ? undefined
        : setTimeout(
            () => giveUp(new WmsWorkerError("Timeout", `Not done in ${timeoutMs} ms`)),
            timeoutMs,
          );
    try {
      // Throws when there is something in it that cannot be copied.
      this.post({ ...call, id });
      return await answer;
    } finally {
      this.#pending.delete(id);
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  /** Rejects everything that is pending or still to come. */
  end(reason: WmsWorkerError): void {
    this.#ended ??= reason;
    this.#listening.abort();
    for (const { reject } of this.#pending.values()) {
      reject(this.#ended);
    }
    this.#pending.clear();
  }

  #receive(data: ToClient): void {
    switch (data.kind) {
      case "ready":
        this.#ready = true;
        break;
      case "answer": {
        const pending = this.#pending.get(data.id);
        if (pending === undefined) {
          discard(data.value);
        }
        pending?.resolve(data.value);
        break;
      }
      case "error":
        this.#pending.get(data.id)?.reject(fromData(data.error));
        break;
      default:
        this.#onEvent(data);
    }
  }

  /** An error in the worker that nothing caught. Before it is ready, it never will be. */
  #fail(event: ErrorEvent): void {
    const said = event.message ? `: ${messageOf(event.message)}` : "";
    if (this.#ready) {
      const message = `An error in the worker that nothing caught${said}`;
      this.#onEvent({ kind: "failure", error: { code: "WorkerFailed", message } });
    } else {
      this.end(new WmsWorkerError("WorkerFailed", `The worker could not be started${said}`));
    }
  }
}
