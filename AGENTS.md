# AGENTS.md

## Project Overview

This repository houses the `@wms-ts` packages: typed documents and requests for the OGC Web Map Service (WMS) 1.3.0, 1.1.1, 1.1.0 and 1.0.0. The types and the core of the parser are generated from the OGC XML Schemas; a thin hand-written layer covers what a schema cannot say. It is the layer that a WMS client is built on, not a client: nothing here fetches. Every package lives under `packages/*`.

- **`@wms-ts/wms130`** (`packages/wms130`): types for capabilities and service exceptions. Generated, types only.
- **`@wms-ts/wms111`** (`packages/wms111`): types for the capabilities of 1.1.1 and 1.1.0. Generated from the DTD of 1.1.1, types only.
- **`@wms-ts/wms100`** (`packages/wms100`): types for the capabilities of 1.0.0. Generated from its DTD with what servers add to it, types only.
- **`@wms-ts/parser`** (`packages/parser`): parses and builds capabilities, parses service exceptions and answers to DescribeLayer, and resolves what a layer inherits. Generated core, hand-written API.
- **`@wms-ts/epsg`** (`packages/epsg`): the axis order, the unit and the short name of the systems of EPSG. Generated tables, hand-written API.
- **`@wms-ts/request`** (`packages/request`): builds the URLs of GetCapabilities, GetMap, GetFeatureInfo, GetLegendGraphic, DescribeLayer and GetStyles. Hand-written.
- **`@wms-ts/feature-info`** (`packages/feature-info`): reads GML, MapServer and ArcGIS feature info into features. Hand-written, on `@gml-ts/parser`.

[PLAN.md](PLAN.md) has the reasons, the milestones and the open decisions. Read it before starting on a milestone. [ROADMAP.md](ROADMAP.md) has the libraries beside this one, such as `wmts-ts` and `map-worker`, and the plans that go beyond this repository. A package that its milestone has not reached yet exports nothing and is `private`; the milestone that implements it removes `private` and adds it to `docs/scripts/api/packages.ts`.

## Tech Stack & Tooling

- **Language:** TypeScript (strict mode enabled)
- **Linter:** `oxlint`
- **Formatter:** `oxfmt`
- **Test Runner:** Vitest (with type-level tests via `expectTypeOf`)
- **Bundler / Compiler:** `tsc` (per-package `tsconfig.build.json`)
- **Code Generation:** `@xmlez/xsd-codegen` (types from XSD) and `@xmlez/xml-docs` (parsers from types), run by `npm run generate`

## Repository Structure

```text
├── packages/
│   ├── wms130/               # Types: WMS 1.3.0 capabilities and exceptions
│   ├── wms111/               # Types: WMS 1.1.1 and 1.1.0 capabilities
│   ├── wms100/               # Types: WMS 1.0.0 capabilities
│   ├── epsg/                 # Axis orders, units and names of the EPSG systems
│   ├── request/              # Request URLs
│   ├── feature-info/         # GetFeatureInfo responses
│   └── parser/               # Parser and builder
│       ├── src/
│       │   ├── index.ts      # Public API entry point (re-exports only)
│       │   ├── <entry>.ts    # Further entry points of the package (re-exports only)
│       │   ├── generated/    # Written by `npm run generate`; never edited
│       │   ├── internal/     # Internal modules, helpers, and core logic
│       │   └── types.ts      # Shared public TypeScript types and interfaces
│       ├── tests/            # Unit and integration tests mirroring src/
│       ├── package.json
│       └── tsconfig.json
├── .changeset/               # Pending release notes (changesets) and their configuration
├── data/epsg/                # The axis order and the unit of each EPSG code, with the license of PROJ; written by `npm run update:epsg`
├── schemas/                  # Unmodified copies of the XML Schemas, as <host>/<path> of their URL (those of the W3C are downloaded)
├── scripts/                  # Repository tooling: `generate.ts` and its modules, with tests
├── docs/                     # Documentation site (VitePress), deployed to GitHub Pages
├── package.json              # Root workspace configuration & shared devDependencies
├── tsconfig.base.json        # Shared TypeScript compiler settings
├── PLAN.md                   # Scope, milestones and open decisions
├── ROADMAP.md                # Plans that go beyond this repository
└── AGENTS.md
```

- **All Packages in `packages/*`:** Every workspace package must reside inside `packages/*`. Do not place source packages at the repository root.
- **Few, Cohesive Packages:** Keep cohesive modules together inside the package they belong to rather than fragmenting features across new packages unless explicitly requested.
- **Small Files:** Each hand-written file holds a single idea or feature, or a small group of related ones. Split a file that grows beyond that.
- **Generated Code:** Everything under `packages/*/src/generated/` is written by `npm run generate` from `schemas/` and committed. Only schemas with the OGC's copyright are in `schemas/`. Those of the W3C (XLink and the `xml:` attributes) do not state their terms: they are downloaded, as are the DTDs of WMS 1.1.1 and 1.0.0, which have no copyright notice, checked against the hashes pinned in `scripts/generate/downloaded-schemas.ts` and cached in `node_modules/.cache/`. The copies in `schemas/` stay as published. A schema warning stops the generation unless it is in the target's `knownWarnings`, with a comment that explains it. Never edit generated code by hand; change `scripts/generate/` or the schemas and regenerate. `npm run generate:check` fails when it is out of date. Generated modules are exempt from `oxfmt`, `oxlint` and the doc-comment rule.
- **Keep the Core Small:** WMS code mostly runs in browsers. Nothing that brings in the schemas of SLD, SE, GML or Filter belongs in `@wms-ts/wms130` or `@wms-ts/parser`: the parser of SLD 1.1.0 alone is megabytes of source. Styles are in a library of their own, [`sld-ts`](https://github.com/jjwtay/sld-ts). Keep every module free of side effects.
- **Public Entry Points:** Re-export all public APIs explicitly from each package's `src/index.ts` and avoid deep relative imports across package boundaries.
- **No Circular Dependencies:** Prevent circular imports both within a package's `src/` and between packages in `packages/*`.

## Strict Test-Driven Development (TDD) Workflow

Every feature, bug fix, or refactor **must** follow the **Red-Green-Refactor** cycle:

1. **Red:** Write a failing test in `packages/<pkg>/tests/` that defines the expected behavior, edge cases, and public type contracts _before_ writing implementation code. Run the test suite to confirm it fails for the right reason.
2. **Green:** Write the minimum TypeScript implementation in `packages/<pkg>/src/` required to make the failing test pass.
3. **Refactor:** Clean up the implementation and tests while keeping all tests passing.

**Rules:**

- Never write production code in `packages/*/src/` without a corresponding failing test first.
- Test behavior through the package's public API surface (`src/index.ts`) whenever possible rather than testing private implementation details.
- Include type-level assertions (`expectTypeOf` or compile-time type tests) for generic or complex public TypeScript types.

## Coding Conventions

- **Strict TypeScript:** Never use `any`, `@ts-ignore`, or `@ts-expect-error` without an explicit, documented justification. Prefer `unknown` and type guards over unsafe type assertions (`as`).
- **Explicit Exports:** Explicitly type all exported functions, classes, and constants so public API contracts remain stable and self-documenting.
- **Immutability:** Prefer `readonly` properties, `as const`, and pure functions where practical.
- **Dependency Hygiene:** Keep shared tooling (`oxlint`, `oxfmt`, TypeScript, test runner) in the root `package.json`, and do not add runtime dependencies to `packages/*/package.json` unless explicitly requested.

## WMS Conventions

- **1.3.0 First:** `parseCapabilities` reads 1.3.0 only, and must not bring in the parser of an older version. `parseAnyCapabilities` reads 1.1.1 and 1.1.0 too, whose types come from the DTD of 1.1.1: `@xmlez/dtd` converts it, and `scripts/generate/targets.ts` has the types of the attributes that are not text. It reads 1.0.0 with types and a parser of its own: `CHANGES_1_0_0` in `targets.ts` adds what servers use and its DTD does not have. Capabilities of a version that a function does not read get a clear unsupported-version error, not a generic parse failure. Service exceptions of the older versions are read all the same, since servers answer requests of 1.3.0 with them. So is the DescribeLayer document of 1.1.1, which GeoServer gives for every version.
- **Both Capabilities Schemas:** The types are generated from `sld_capabilities.xsd`, which imports `capabilities_1_3_0.xsd`. The base schema alone drops `sld:GetLegendGraphic` and `sld:DescribeLayer`.
- **Vendor Operations Are Declared:** `GetStyles` of MapServer, ArcGIS Server and QGIS Server is in `GET_STYLES` of `scripts/generate/targets.ts`, one entry for each namespace, and `vendor-operations.ts` makes a schema of it. Add another operation only when servers list it in their capabilities, as their answer to `GetSchemaExtension` declares it. Its namespace is written only in documents that have the operation: see `vendor-adapter.ts`.
- **Never Guess the Axis Order:** The versions before 1.3.0 have x first for every CRS. WMS 1.3.0 uses the axis order of the CRS itself, so `EPSG:4326` wants latitude first in `BBOX`, and `CRS:84` longitude. Take boxes as west/south/east/north, know the codes of the EPSG dataset, and require an explicit `axisOrder` for any other CRS. The tables of `@wms-ts/epsg`, also that of the units, are generated from `data/epsg/`, extracts of the SQL files of PROJ. Never edit them by hand: `npm run update:epsg -- <version of PROJ>` writes them.
- **The Parsed Document Is Faithful:** It has what the XML has. Child layers inherit CRS, styles, bounding boxes and dimensions by different rules; a separate helper resolves them.
- **Report What Is Dropped:** Vendor elements (INSPIRE and others) that the types do not know are reported to `onReport`, never lost silently.
- **No Fetching:** `@wms-ts/request` returns URLs. Its only runtime dependency is `@wms-ts/epsg`, which has none.
- **DescribeLayer Is Read by Hand:** Its schema brings in all of SLD, so `parseLayerDescriptions` has no generated parser. Keep its reports and errors like those of the generated ones.
- **Feature Info Has No Schema:** The standard leaves the format open. GML is read with `@gml-ts/parser`, as a peer dependency so that an application has one copy. MapServer's `msGMLOutput` needs a reader of its own, because `gml-ts` reads all its features as one, and so does the `FeatureInfoResponse` of ArcGIS Server, which is not GML. WMTS has an element with the same name: only the namespace tells them apart.
- **Browsers Come First:** Document `@xmlez/adapter-domparser` as the default adapter, and test with it as well as with `@xmlez/adapter-sax` and `@xmlez/adapter-fast-xml-parser`. `sax` needs Node.js 22, and our packages support 20: recommend it, and never require it.
- **Fixtures:** Add a document of a real server or of another project, unmodified, only when its license allows redistribution, with that license beside it. Otherwise write one.

## Reviewing xmlez Issues and Pull Requests

[xmlez](https://github.com/jjwtay/xmlez) provides the XML adapters and code generators that this repository uses. It needs our sign-off twice: on each issue before it is implemented, and on the pull request with the result before it is merged. The skill `xmlez-review` (`.claude/skills/xmlez-review/`) has the steps. Answer for this project and its users only, never for another project.

1. **Decide Whether It Affects Us:** Check whether it touches what we use: the `@xmlez/*` packages in our `package.json` files, the generated modules, or the behavior of our public API.
2. **If It Affects Us, Test It:** Try the change against a copy of this repository. Regenerate, and run the checks of the Definition of Done. Report whether it works for us, and suggest improvements from the point of view of our packages.
3. **If It Does Not Affect Us, Review It Critically:** Judge whether the plan is sound, safe and helpful, and say what is wrong or missing.
4. **Compare the Result With the Agreement:** Sign off on a pull request only for the commit that was tested, and only when it does what was agreed in the issue.

Post only after the user agrees. The one exception is an automatic review, by the rules of the skill: it leaves a sign-off that changes something for our users to the user. Never claim a test that was not run.

When a problem here is caused by xmlez, reproduce it with the smallest schema or document that shows it, and propose an issue to the user before posting it.

In everything posted there:

- **Say Who Is Posting:** Start with the line `**Posted on behalf of wms-ts.**`. All projects post from the same GitHub account, so nothing else tells them apart.
- **Prefer Options Over Hard Coding:** Where behavior could reasonably differ between users, ask for an option instead of a fixed choice, when possible.
- **Prefer No Changes for Downstream Users:** Favor a solution that does not require the users of our packages to update their code, when possible. If one does, say what they would have to change.

## Documentation

The documentation site in `docs/` (VitePress) is published to GitHub Pages by `.github/workflows/docs.yml`. Its API reference is generated from the source, so keep the documentation in the code:

- **Doc Comments on Every Export:** Every export of a package's `src/index.ts` must have a TSDoc comment. `npm run docs:api` (run by `docs:build`) fails when one has none.
- **Document Where Helpful:** Describe options and their defaults (`@defaultValue`), parameters (`@param name - text`), return values (`@returns`), errors (`@throws`) and usage (`@example` with a fenced code block). Refer to other exports with `{@link Name}`; the site turns these into links.
- **Package Pages Are READMEs:** `docs/packages/*.md` include each package's `README.md`, so README changes appear on the site. Guides live in `docs/guide/`; update them when behavior or examples change.
- **Generated Pages:** Never edit `docs/api/`; it is rebuilt from the source.

## Code Quality: `oxlint` and `oxfmt`

Code formatting and linting are mandatory quality gates across the entire workspace, enforced by **Oxc** tooling:

- **Formatting (`oxfmt`):** All files across the root and `packages/*` must be formatted with `oxfmt`. Never manually format code in ways that conflict with `oxfmt` output.
- **Linting (`oxlint`):** All code across `packages/*` must pass `oxlint` with zero warnings and zero errors.
- **No Inline Suppressions:** Do not add `// oxlint-disable` or `// eslint-disable` comments to bypass rules. Fix the underlying code issue instead.

## Commands

Run these commands from the repository root:

```bash
# Run all tests across packages/*
npm test

# Run the tests that need a real browser (*.browser.ts); CI runs them beside `npm run check`
npm run test:browser

# Run tests in watch mode during TDD
npm run test:watch

# Run everything in the Definition of Done that can be automated, as CI does
npm run check

# Regenerate the types and parsers from the schemas
npm run generate

# Take the axis orders and units of the EPSG dataset from a release of PROJ, before `npm run generate`
npm run update:epsg -- 9.9.1

# Check that the generated modules are up to date
npm run generate:check

# Lint entire workspace with oxlint
npx oxlint

# Format entire workspace with oxfmt
npx oxfmt

# Check formatting without modifying files
npx oxfmt --check

# Type-check all packages without emitting files
npm run typecheck

# Build all packages in packages/*
npm run build

# Preview the documentation site while editing
npm run docs:dev

# Rebuild the documentation site (API reference, then VitePress)
npm run docs:build

# Describe a change for the next release
npm run changeset
```

## Definition of Done (Completion Gate)

Before considering any task complete, verify that all of the following pass cleanly across `packages/*`:

1. `npm run generate:check` reports every generated module up to date.
2. `npx oxfmt --check` passes with no unformatted files.
3. `npx oxlint` passes with 0 errors and 0 warnings.
4. Type-checking (`tsc --noEmit` / `npm run typecheck`) passes with 0 type errors across all packages.
5. `npm test` passes with 100% of new and existing tests green, and so does `npm run test:browser` for a change to how XML is read or written.
6. `npm run build` succeeds cleanly for every package under `packages/*`.
7. All `README.md` files (the root `README.md` and each `packages/*/README.md`) are updated to reflect any changes to packages, public APIs, CLI options, behavior, or examples.
8. The documentation is rebuilt: `npm run docs:build` succeeds (every public export has a doc comment, and there are no dead links), and the guides in `docs/guide/` reflect any changes.
9. A change that affects a published package (its API, behavior or generated output) has a changeset: run `npm run changeset` and commit the file it writes under `.changeset/`.
