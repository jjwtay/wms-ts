function isFunction(value: unknown): value is (...args: never) => unknown {
  return typeof value === "function";
}

/** The default export of the module at `url`, which has to be a function. */
export async function importFactory(url: string): Promise<(...args: never) => unknown> {
  // The URL is only known now, so a bundler has to leave this import as it is.
  const module: unknown = await import(/* @vite-ignore */ /* webpackIgnore: true */ url);
  const factory =
    typeof module === "object" && module !== null && "default" in module
      ? module.default
      : undefined;
  if (!isFunction(factory)) {
    throw new Error("its default export is not a function");
  }
  return factory;
}
