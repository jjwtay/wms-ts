/** What the two sides of the plugin `square.ts` say to each other. */
export interface SquareContract {
  readonly options: {
    readonly name: string;
    readonly color: string;
    readonly crs?: readonly string[];
    readonly behavior?: "draw" | "throw" | "hang" | "busy" | "chunks" | "wrong size";
    /** Only fill the upper half. */
    readonly half?: boolean;
  };
  readonly messages: { readonly type: "square:color"; readonly color: string };
  readonly requests: {
    readonly "square:heard": {
      readonly message: object;
      readonly answer: { readonly heard: readonly string[]; readonly aborted: number };
    };
    readonly "square:styles": {
      readonly message: { readonly styles: readonly string[] };
      readonly answer: { readonly count: number };
    };
    readonly "square:uncloneable": { readonly message: object; readonly answer: unknown };
  };
  readonly events: {
    readonly type: "square:colored" | "square:disposed";
    readonly color: string;
  };
}
