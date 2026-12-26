import type { InfoRequest, PluginContract } from "../../../src/plugin.js";

/** What the plugin was asked, so that a test can see it. */
export interface Seen {
  readonly id: string;
  readonly request: InfoRequest;
}

export interface InfoContract extends PluginContract {
  readonly options: {
    readonly name: string;
    /** Without it, the layer says nothing about it. */
    readonly queryable?: boolean;
    readonly formats?: readonly ("application/x-seen" | "text/html")[];
    readonly behavior?: "answer" | "nothing" | "throw" | "hang" | "uncloneable";
    /** Leaves out the function that answers. */
    readonly mute?: boolean;
    /** The name of a layer inside of the layer. */
    readonly child?: string;
  };
  readonly requests: {
    readonly "info:count": {
      readonly message: object;
      readonly answer: { readonly asked: number; readonly aborted: number };
    };
  };
  readonly info: {
    readonly "application/x-seen": Seen;
    readonly "text/html": string;
  };
}
