---
layout: home

hero:
  name: wms-ts
  text: Typed WMS for TypeScript
  tagline: The documents and requests of WMS 1.3.0, 1.1.1 and 1.1.0, with types generated from the OGC schemas.
  image:
    src: /logo.svg
    alt: wms-ts logo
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
  - title: Build requests
    details: getMapUrl and the like write the URLs, with each box in the axis order that its coordinate reference system wants.
    link: /packages/request
    linkText: "@wms-ts/request"
  - title: Read feature info
    details: parseFeatureInfo reads GML and the output of MapServer and ArcGIS Server into features, ready for GeoJSON.
    link: /packages/feature-info
    linkText: "@wms-ts/feature-info"
  - title: WMS 1.3.0
    details: Types for every element of capabilities and service exceptions, with the operations that SLD adds.
    link: /packages/wms130
    linkText: "@wms-ts/wms130"
  - title: WMS 1.1.1 and 1.1.0
    details: Types for the capabilities of older servers. parseAnyCapabilities finds the version of a document.
    link: /packages/wms111
    linkText: "@wms-ts/wms111"
  - title: WMS 1.0.0
    details: Types for the capabilities of the first version, with the formats that servers add to it.
    link: /packages/wms100
    linkText: "@wms-ts/wms100"
---
