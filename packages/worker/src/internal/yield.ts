/**
 * Lets the messages through that are waiting for the worker, such as one that aborts the
 * request. A plugin that draws in chunks awaits this between them, and then looks at its signal.
 *
 * It is a message itself, since those are handled in order. `scheduler.yield()` goes on before
 * them, and `setTimeout` waits for some milliseconds.
 *
 * @example
 * ```ts
 * for (const chunk of chunks) {
 *   draw(chunk);
 *   await yieldToMessages();
 *   signal.throwIfAborted();
 * }
 * ```
 */
export async function yieldToMessages(): Promise<void> {
  const { port1, port2 } = new MessageChannel();
  await new Promise<void>((resolve) => {
    port1.addEventListener("message", () => resolve(), { once: true });
    port1.start();
    port2.postMessage(undefined, []);
  });
  port1.close();
}
