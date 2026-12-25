# Contributing

wms-ts is an npm workspaces monorepo: every package lives in `packages/*`,
and this site lives in `docs/`. The conventions are in
[AGENTS.md](https://github.com/jjwtay/wms-ts/blob/main/AGENTS.md); in short,
changes are test-driven, strictly typed, linted with oxlint and formatted
with oxfmt.

## Commands

```sh
npm install
npm run generate    # types from the schemas, then parsers from the types
npm test            # vitest: runtime and type-level tests
npm run test:browser # the tests that need a real browser
npm run typecheck   # tsc --noEmit for every package and the scripts
npm run lint        # oxlint, zero warnings
npm run format      # oxfmt
npm run build       # tsc -> packages/*/dist
npm run docs:build  # this site, into docs/.vitepress/dist
npm run check       # all of the above but test:browser
```

`.github/workflows/ci.yml` runs `npm run check` on every pull request and on
every push to `main`, and `npm run test:browser` beside it. That one needs a
browser once: `npx playwright install --with-deps --only-shell chromium`. Its
tests are the files `*.browser.ts`, which `npm test` does not run.

## Generated code

Everything under `packages/*/src/generated/` is written by
`npm run generate` and committed. Do not edit it; change the generator
(`scripts/generate/`), or update `@xmlez/xsd-codegen` and `@xmlez/xml-docs`,
and run the script again. `npm run generate:check`, part of `npm run check`,
fails when the committed modules are out of date.

The schemas in `schemas/<host>/<path>` are unmodified copies of the published
files, laid out by their URL. To add a schema, save it at the path of its URL
and add a target to `scripts/generate/targets.ts`.

A target can be a DTD too, which `@xmlez/dtd` converts to a schema. A DTD only has text:
its target says which attributes are numbers or booleans. When servers use more than the DTD
has, as in WMS 1.0.0, the target adds that before the conversion.

The schemas of XLink and of the `xml:` attributes, of the W3C, and the DTDs of WMS 1.1.1 and 1.0.0
do not say under which terms they can be copied, so they are not in the repository. Generating
downloads them the first time and keeps them in `node_modules/.cache/`, so it
needs the network once after each `npm ci`. The SHA-256 of each is pinned in
`scripts/generate/downloaded-schemas.ts`, and generation fails when the published
file is another one.

The axis order of each EPSG code is in `data/epsg/axis-orders.txt`. To take it from a
newer release of [PROJ](https://proj.org), which has the EPSG dataset, run
`npm run update:epsg -- <version>`, look at the difference, and run `npm run generate`. Then
write the new versions in the README of `@wms-ts/request`.

A warning of a schema stops the generation, unless it is in the `knownWarnings`
of its target. There are none so far.

## Adding a package

Until it does something, a package has `"private": true` in its `package.json`, so that
it cannot be published. When it is implemented, remove `private`, add it to
`docs/scripts/api/packages.ts`, and give it a page in `docs/packages/`.

## Test fixtures

`packages/parser/tests/fixtures/` has the capabilities of four servers, and
`packages/feature-info/tests/fixtures/` an answer of MapServer. Their READMEs say where
they come from. Add a file of others only when its license allows
redistribution, with that license beside it.

## Releasing

All `@wms-ts/*` packages share one version, managed with
[changesets](https://github.com/changesets/changesets):

```sh
npm run changeset   # describe a change that should be released; commit the file
npm run version     # apply pending changesets: versions, changelogs, lockfile
npm run release     # npm run check, then publish what is not on npm yet
```

Packages are published with only `dist`. In this repository each package's
`exports` also has a `@wms-ts/source` condition pointing at its TypeScript
source, so that tests never need a build; `scripts/source-condition.ts`
removes it from `package.json` while a package is packed (`prepack`) and
puts it back afterwards (`postpack`).
