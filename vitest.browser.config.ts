import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

import { fakeWms } from "./packages/worker/tests/fake-wms.ts";

/** The tests that need a real browser: `npm run test:browser`. */
export default defineConfig({
  plugins: [fakeWms()],
  resolve: {
    // As in vitest.config.ts: workspace packages are read from their sources.
    conditions: ["@wms-ts/source"],
  },
  test: {
    include: ["packages/*/tests/**/*.browser.ts"],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
