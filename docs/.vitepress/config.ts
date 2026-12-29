import { defineConfig } from "vitepress";

import { API_PACKAGES, REPOSITORY } from "../scripts/api.ts";
import { readmeLink } from "../scripts/links.ts";
import { nav, sidebar } from "./navigation.ts";

/** The site is served from `https://<owner>.github.io/wms-ts/`; set DOCS_BASE to serve it elsewhere. */
const base = process.env["DOCS_BASE"] ?? "/wms-ts/";

/** The published site. Link previews need the absolute URL of their image. */
const SITE = "https://jjwtay.github.io/wms-ts/";

/** Every package with a page under `packages/`, and in the API reference. */
const PACKAGES = API_PACKAGES.map((entry) => entry.slug);

export default defineConfig({
  title: "wms-ts",
  titleTemplate: ":title · wms-ts",
  description:
    "Typed WMS 1.3.0 for TypeScript: capabilities, service exceptions, requests and feature info.",
  base,
  // VitePress does not add the base to links in `head`.
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${base}logo.svg` }],
    ["meta", { property: "og:image", content: `${SITE}social.png` }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
  ],
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ["scripts/**", "tests/**", "README.md"],
  markdown: {
    theme: { light: "github-light", dark: "github-dark" },
    config: (md) => {
      // README links are relative to the package directory on GitHub.
      md.core.ruler.push("readme-links", (state) => {
        const page = typeof state.env.relativePath === "string" ? state.env.relativePath : "";
        for (const token of state.tokens) {
          for (const child of token.children ?? []) {
            const href = child.type === "link_open" ? child.attrGet("href") : null;
            if (href !== null) {
              child.attrSet(
                "href",
                readmeLink(href, page, { repository: REPOSITORY, packages: PACKAGES }),
              );
            }
          }
        }
      });
    },
  },
  themeConfig: {
    logo: "/logo.svg",
    nav,
    sidebar,
    outline: { level: [2, 3] },
    search: { provider: "local" },
    socialLinks: [{ icon: "github", link: REPOSITORY }],
    editLink: {
      // Serialized into the client bundle: it cannot use variables of this module.
      pattern: ({ filePath }) => {
        const pkg = /^packages\/([^/]+)\.md$/.exec(filePath)?.[1];
        const file = pkg === undefined ? `docs/${filePath}` : `packages/${pkg}/README.md`;
        return `https://github.com/jjwtay/wms-ts/edit/main/${file}`;
      },
      text: "Edit this page on GitHub",
    },
    footer: {
      message: "Typed WMS for TypeScript.",
      copyright: `<a href="${REPOSITORY}">wms-ts on GitHub</a>`,
    },
  },
});
