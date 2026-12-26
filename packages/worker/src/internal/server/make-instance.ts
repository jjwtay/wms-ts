type Make = (...args: readonly unknown[]) => unknown;

interface Initializable {
  readonly init: () => unknown;
}

function canBeInitialized(value: unknown): value is Initializable {
  return (
    typeof value === "object" &&
    value !== null &&
    "init" in value &&
    typeof value.init === "function"
  );
}

/** Whether `new` works: arrow functions and async ones have no `prototype`, and classes do. */
function isConstructor(value: Make): boolean {
  return "prototype" in value && value.prototype !== undefined;
}

/**
 * Makes an instance with the default export of the module at `url`: a class, or a function that
 * gives the instance or a promise of it. `new` also gives what an ordinary function returns.
 * Waits for its `init`, when it has one.
 */
export async function makeInstance(url: string, ...args: readonly unknown[]): Promise<unknown> {
  // The URL is only known now, so a bundler has to leave this import as it is.
  const module: unknown = await import(/* @vite-ignore */ /* webpackIgnore: true */ url);
  const make =
    typeof module === "object" && module !== null && "default" in module
      ? module.default
      : undefined;
  if (typeof make !== "function") {
    throw new Error("its default export is not a class or a function");
  }
  const instance: unknown = await (isConstructor(make as Make)
    ? Reflect.construct(make, args)
    : (make as Make)(...args));
  if (canBeInitialized(instance)) {
    await instance.init();
  }
  return instance;
}
