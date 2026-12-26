# Introduction

wms-ts is a set of TypeScript packages for the OGC Web Map Service (WMS) 1.3.0, 1.1.1, 1.1.0 and 1.0.0.
It is the typed layer that a WMS client is built on, and does not fetch anything
itself.

The packages are on npm:

| Package                                          | What it is                                                                     | Status |
| ------------------------------------------------ | ------------------------------------------------------------------------------ | ------ |
| [`@wms-ts/wms130`](/packages/wms130)             | Types for capabilities and service exceptions                                  | Ready  |
| [`@wms-ts/wms111`](/packages/wms111)             | Types for the capabilities of WMS 1.1.1 and 1.1.0                              | Ready  |
| [`@wms-ts/wms100`](/packages/wms100)             | Types for the capabilities of WMS 1.0.0                                        | Ready  |
| [`@wms-ts/parser`](/packages/parser)             | Parses and builds capabilities, parses exceptions and answers to DescribeLayer | Ready  |
| [`@wms-ts/request`](/packages/request)           | Builds the URLs of requests                                                    | Ready  |
| [`@wms-ts/feature-info`](/packages/feature-info) | Reads the responses to GetFeatureInfo                                          | Ready  |
| [`@wms-ts/epsg`](/packages/epsg)                 | The axis order, the unit and the short name of the systems of EPSG             | Ready  |

The milestones, and what may come next, are in the
[plan](https://github.com/jjwtay/wms-ts/blob/main/PLAN.md).

The types are not written by hand. They are generated from the published XML
Schemas with
[`@xmlez/xsd-codegen`](https://jjwtay.github.io/xmlez/packages/xsd-codegen), and
the parsers from the types with
[`@xmlez/xml-docs`](https://jjwtay.github.io/xmlez/packages/xml-docs).

## Older versions

WMS 1.3.0 comes first, and is what the functions read and write by default. For a server
that does not have it, versions 1.1.1, 1.1.0 and 1.0.0 work too, from the capabilities to the
map: see [Older versions](/packages/parser#older-versions) of `@wms-ts/parser`.

Next: [Getting started](/guide/getting-started).
