---
layout: home

hero:
  name: wms-ts
  text: Typed WMS for TypeScript
  tagline: The documents and requests of WMS 1.3.0, with types generated from the OGC schemas.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/wms-ts

features:
  - title: Parse and build
    details: parseCapabilities reads what a server offers, and reports what it drops. resolveLayer fills in what layers inherit.
    link: /packages/parser
    linkText: "@wms-ts/parser"
  - title: WMS 1.3.0
    details: Types for every element of capabilities and service exceptions, with the operations that SLD adds.
    link: /packages/wms130
    linkText: "@wms-ts/wms130"
---
