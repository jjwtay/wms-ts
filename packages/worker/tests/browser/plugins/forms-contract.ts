import type { PluginContract } from "../../../src/plugin.js";

export interface FormsContract extends PluginContract {
  readonly options: { readonly name: string };
}
