/** The site's navigation bar and sidebar. */
import type { DefaultTheme } from "vitepress";

import { API_PACKAGES } from "../scripts/api.ts";

const guideItems: DefaultTheme.SidebarItem[] = [
  { text: "Introduction", link: "/guide/introduction" },
  { text: "Getting started", link: "/guide/getting-started" },
  { text: "Contributing", link: "/guide/contributing" },
];

const packageItems: DefaultTheme.SidebarItem[] = API_PACKAGES.map((entry) => ({
  text: entry.slug,
  link: `/packages/${entry.slug}`,
}));

/** The same pages as `packageItems`, typed for the nav menu. */
const packageNavItems: DefaultTheme.NavItemWithLink[] = API_PACKAGES.map((entry) => ({
  text: entry.slug,
  link: `/packages/${entry.slug}`,
}));

const apiItems: DefaultTheme.SidebarItem[] = [
  { text: "Overview", link: "/api/" },
  ...API_PACKAGES.map((entry) => ({ text: entry.name, link: `/api/${entry.slug}` })),
];

export const nav: DefaultTheme.NavItem[] = [
  { text: "Guide", link: "/guide/introduction", activeMatch: "/guide/" },
  { text: "Packages", items: packageNavItems, activeMatch: "/packages/" },
  { text: "API", link: "/api/", activeMatch: "/api/" },
];

export const sidebar: DefaultTheme.Sidebar = [
  { text: "Guide", items: guideItems },
  { text: "Packages", items: packageItems },
  { text: "API reference", collapsed: true, items: apiItems },
];
