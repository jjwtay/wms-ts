/**
 * The file of the worker: starts the server when it is loaded. It exports nothing.
 */
import { serve, type ServerScope } from "./internal/server/serve.js";

// The types of the DOM have the global scope of a page, and those of a worker cannot be
// loaded beside them.
serve(globalThis as unknown as ServerScope);
