# RFC-0012 — Public Entry Points per Need

## Status

Proposed (tests phase, then v0.2.0 for plugins)

---

## Dependencies

This RFC extends:

- RFC-0007-public-type-export-strategy
- RFC-0006-evolutions-for-isolated-testing (unit tests of the classes)

---

## Context

The package has one public entry point (`@kamie-oss/core`: `CLI` and
`ts/publicTypes.ts`), built for applications.

Other consumers need other surfaces:

- Core tests import internal types straight from the sources
  (`tests/lib/types.ts`, `tests/lib/createRuntimeTest.ts` import
  `CLIInitOptions`, the `Core*Shape` types and `RuntimeAppShape` from `@types`).
- Unit tests will need the classes themselves (managers, services, builders).
- Plugins (v0.2.0) will need their own contracts.

The package already declares a second entry, `./dev`
(`dist/dev/index.js`), but it is the same `ts/index.ts` built with
sourcemaps, without a `types` condition.

## Proposal

One package, several entry points (package.json `exports` subpaths, one
tsup entry each). An application only receives what it imports.

- `@kamie-oss/core`: application API (`CLI`, `publicTypes.ts`). Unchanged.
- `@kamie-oss/core/tests` (replaces `./dev`): `testsTypes.ts`, everything the
  Core tests need, built with sourcemaps and a `types` condition. Tests then
  import `CLI` and their types from it, never from the sources.
- `@kamie-oss/core/plugins` (v0.2.0): `pluginsTypes.ts`, plugin contracts.

No build variant producing a different package content: one published
artifact per version.

## Open questions

- Exact name of the tests entry: subpath of this package (`@kamie-oss/core/tests`)
  or a separate package name (`@kamie-oss/core-tests`, which would mean a second
  published package).
- Inventory of `testsTypes.ts`: start from the current `@types` imports of
  `tests/`, then the classes needed by unit tests.
- Whether the tests entry is published or kept out of `files`.

## Non Goals

- Changing the application entry point beyond RFC-0007.
