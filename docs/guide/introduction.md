# Introduction

wms-ts is a set of TypeScript packages for the OGC Web Map Service (WMS) 1.3.0.
It is the typed layer that a WMS client is built on, and does not fetch anything
itself.

It is under construction, and nothing is on npm yet:

| Package                                          | What it is                                                | Status |
| ------------------------------------------------ | --------------------------------------------------------- | ------ |
| [`@wms-ts/wms130`](/packages/wms130)             | Types for capabilities and service exceptions             | Ready  |
| [`@wms-ts/parser`](/packages/parser)             | Parses and builds capabilities, parses service exceptions | Ready  |
| [`@wms-ts/request`](/packages/request)           | Builds the URLs of requests                               | Ready  |
| [`@wms-ts/feature-info`](/packages/feature-info) | Reads the responses to GetFeatureInfo                     | Ready  |

The milestones are in the
[plan](https://github.com/jjwtay/wms-ts/blob/main/PLAN.md).

The types are not written by hand. They are generated from the published XML
Schemas with
[`@xmlez/xsd-codegen`](https://jjwtay.github.io/xmlez/packages/xsd-codegen), and
the parsers from the types with
[`@xmlez/xml-docs`](https://jjwtay.github.io/xmlez/packages/xml-docs).

## Only WMS 1.3.0

Versions 1.0.0, 1.1.0 and 1.1.1 are defined by DTDs, not by XML Schemas, and are
not supported. A server that offers only those cannot be used with these packages.

Next: [Getting started](/guide/getting-started).
