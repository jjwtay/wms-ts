/** Starts the server of this package. Bundlers look for just this form, so keep it as it is. */
export function defaultWorker(): Worker {
  return new Worker(new URL("../server.js", import.meta.url), { type: "module" });
}
