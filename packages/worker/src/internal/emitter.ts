/** Listeners by the type of an event. */
export class Emitter<Events extends object> {
  readonly #listeners = new Map<keyof Events, Set<(event: never) => void>>();

  /** Gives a function that stops listening. */
  on<K extends keyof Events>(type: K, listener: (event: Events[K]) => void): () => void {
    // Wrapped, so that a function that listens twice can also stop twice.
    const entry = (event: Events[K]): void => listener(event);
    const entries = this.#listeners.get(type) ?? new Set();
    this.#listeners.set(type, entries.add(entry));
    return () => void entries.delete(entry);
  }

  emit<K extends keyof Events>(type: K, event: Events[K]): void {
    for (const listener of this.#listeners.get(type) ?? []) {
      // `on` only puts listeners for events of `type` here, which a Map cannot express.
      (listener as (event: Events[K]) => void)(event);
    }
  }
}
