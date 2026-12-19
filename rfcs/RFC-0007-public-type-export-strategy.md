# RFC-0007 Public Type Export Strategy

## Implementation Status

**Status:** Implemented in v0.4-rc4
**Confirmed milestone:** 20261204.1.v0.1-prep-rc.5

The public type export strategy is implemented.

The Core exposes its public TypeScript contracts through
the dedicated `ts/publicTypes.ts` file, which is re-exported
by the generated package entrypoint.

The final implementation supports both:

- type-only exports
- runtime exports, including public enums

The generated entrypoint architecture remains unchanged.

Package declaration generation is operational, and
TypeScript declarations are exposed through the package
exports configuration.

The public export inventory will continue to be maintained
as part of API stabilization and future Core development.

A final public API review and consumer validation through
WSC are planned before the v0.1.0 release.

### Update — v0.1.0-rc.6: CLI.init() declaration shapes

The declaration shapes of `CLI.init()` are now public (type-only),
so that a consumer can declare each part apart
(`const x = { ... } as const satisfies CoreEventsShape`) and keep
exactly the same inferred types as an inline declaration:

- `CoreEventsShape`
- `CoreChannelsShape`
- `CoreStagesShape`
- `CoreGlobalsShape`
- `CoreModulesShape`
- `CoreTextsShape`
- `CLISettings`

Before the export, the globals types were renamed so that
`CoreGlobalsShape` is the input level, like every other `Core*Shape`:

- `CustomGlobalsShape` → `CoreGlobalsShape`
- `CustomGlobalsGroupShape` → `CoreGlobalsGroupShape`
- `CoreGlobalsShape` (globals + module `actions` group) → `EffectiveGlobalsShape`
- `GlobalsShape` → `EffectiveGlobalsGroupShape`
- `CustomGlobalsWithModuleActions` → `EffectiveGlobals`
- `CoreGlobalsDecl` → `CoreGlobalsShapeDecl`

The effective level stays internal: it accepts module globals,
which `globals` refuses.

Entry points per need (tests, plugins) are out of scope here:
see RFC-0012.

## Context

While integrating Core into WSC, several TypeScript errors revealed that some runtime types used by the public API are not exported through the package entrypoint.

Example:

```ts
export const cli = CLI.init({...});
```

may trigger errors such as:

```txt
Exported variable 'cli' has or is using name 'CoreEventKind' but cannot be named.
```

The issue appears when consumer projects re-export Core runtime objects.

## Problem

Core currently exposes runtime classes through the package entrypoint.

However, many types used by these public classes remain internal and are not explicitly exported.

As a result, TypeScript cannot always generate valid declarations for consumers.

## Goals

- Define a stable public TypeScript API.
- Separate internal and public type contracts.
- Keep the generated `index.ts` architecture unchanged.
- Allow consumer projects to export and share typed Core instances.
- Support advanced generic inference provided by `CLI.init()`.

## Non Goals

- Export all internal Core types.
- Expose implementation details of managers, services or providers.
- Modify the generated index strategy.

## Decision

Introduce a dedicated file:

```txt
ts/publicTypes.ts
```

This file becomes the official declaration point for public TypeScript contracts.

The generated package entrypoint will automatically re-export these public types.

Example:

```ts
export type * from "./publicTypes";
```

## Public API Principles

A type should be exported if:

- it appears in the public type signature of `CLI`
- it appears in `CLI.init()`
- it appears in `cli.run()`
- it appears in `cli.hooks()`
- it appears in public snapshots or public contracts

A type should remain internal if:

- it is implementation-specific
- it is only consumed by internal services
- it is only consumed by internal managers

## Initial Categories

- Events
- Runtime
- Options
- Modules
- Snapshots
- Configuration

## Migration Strategy

1. Use WSC as the reference consumer.
2. Export missing categories incrementally.
3. Build the complete public type inventory.
4. Deliver through v0.1.0-rc.2.

## Expected Benefits

- Stable public TypeScript API.
- Clear separation between internal and public contracts.
- Better support for multi-file CLI definitions.
- Foundation for future plugin architecture.
