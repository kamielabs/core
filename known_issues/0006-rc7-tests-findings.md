# Findings From The rc.7 Tests

## Summary

Non-blocking findings from the rc.7 tests campaign. Code is frozen for v0.1.0: each finding is documented here and, where a test covers it, pinned as it behaves today (the test cites this file, so a later fix updates it knowingly).

### 1. A separator in place of the action is reported as a missing hook

`task -- run` (module with named actions): the separator stops the module flags phase and the parser jumps to args without reading an action (`lib/managers/50-ParserManager.ts:518-522`).
The runner then finds no hook for an empty action name and throws the fatal `modulesMissingActionHook` (`lib/managers/70-ModulesManager.ts:965`): `hook for module/action task/ doesn't exist`.
Expected: the usage error already used for a missing action (`Action for module task is missing`).

Pinned by `tests/00024.cli-paths.test.ts` ("a separator in place of the action").

### 2. Module flag usage hint keeps a raw `{action}` placeholder

`parserUsageModuleFlag` uses `Help: {helpCli} {module} {action} {flag}` (`lib/data/events/ParserEvents.ts:209`), but module flags are parsed before the action, so no `action` value is given and the placeholder is printed as is: `Help: node app.js help task {action} -a`.
Seen on a repeated module flag and on a value given to a preset module flag.

Pinned by `tests/00024.cli-paths.test.ts` ("a repeated module flag", "a value on a preset module flag").

### 3. Help wording for actions without flags and default actions

* Action help always prints the `Details: Flag: ... help <module> <action> <-f/--flag/--alias>` line, even when the action declares no flag (`help version`, any action without options).
* An unknown flag on a default action module reports `(Module/Action:version)`: the context has the module but no action name.

Pinned by `tests/00025.help-routes.test.ts` ("builtin version module help", "unknown flag on the builtin version module").

### 4. A second hook registration silently replaces the first one

Every registration stores one hook per slot and overwrites it without a warning: `lib/managers/30-StagesManager.ts:391`, `:409`; `lib/managers/60-GlobalsManager.ts:727`; `lib/managers/70-ModulesManager.ts:1038`, `:1113`, `:1130`, `:1187`.
Two `onModuleAction("task", "run", ...)` calls: only the second hook runs.

Pinned by `tests/00027.hook-contract.test.ts` ("Hook registration").

### 5. No guard on the run lifecycle

* A hook registered while the CLI runs is used by the same run when its slot is read later (e.g. `onAfterAction` called from the action hook runs after the action; slot read at `lib/managers/70-ModulesManager.ts:990`).
* `cli.run()` has no guard against a second call (`CLI.ts:464-474`): the second run initializes the context again and fails with the fatal `core.stage.duplicate.env`, which does not name the real cause.

Pinned by `tests/00027.hook-contract.test.ts` ("Hook registration", "Second run of the same CLI instance").

### 6. A hook can swallow a terminal event

`throw()`, `signalThrow()` and `messageThrow()` raise a `CoreEventError` synchronously; a hook that wraps them in a generic `try/catch` swallows the terminal event and the runtime goes on (E7).
Documented as a v0.1 limit with its contract rule (rethrow when `err.name === 'CoreEventError'`): `docs/fr/arch/CORE_STATES.md:108-116`. Not tested on purpose (limit of the language, not a Core behaviour to pin).

### 7. Unknown variable in the stage file path is a raw Error (E4)

`loadEnvFile` resolves the stage file path in strict mode (`lib/helpers/CoreHelpers.ts:181`); an unknown variable makes `resolvePathEnvVars` throw `new Error(...)` (`lib/helpers/CoreHelpers.ts:430-454`), which is neither a CoreError nor a Core event: `cli.run()` rejects with it and no hook runs.
Already documented as E4: `docs/fr/arch/CORE_STATES.md:624`.

Pinned by `tests/00028.i18n-paths-engines.test.ts` ("raw Error on an unknown variable in the stage file path").

### 8. Unknown variable in `localesDir` is reported as a missing catalog

`loadJsonFile` catches the same strict resolution error and returns `FileNotFound` (`lib/helpers/CoreHelpers.ts:247-261`), so the i18n fallback says `catalog_not_found` instead of naming the unresolved variable.

Pinned by `tests/00028.i18n-paths-engines.test.ts` ("catalog_not_found on an unknown variable in localesDir").

## Current Workaround

* 1: none needed, the command still fails with exit code 1.
* 2: none needed, the first line of the error is right.
* 3: none needed, wording only.
* 4: register each hook once.
* 5: register hooks before `cli.run()`; one `cli.run()` per process (instance model, `CLI.ts` header).
* 6: follow the rethrow rule of `CORE_STATES.md`.
* 7, 8: make sure every variable used in stage paths is set.

## Planned Resolution

* 1: report a missing action when the separator comes before it.
* 2: module flag usage hint without the action (`Help: {helpCli} {module} {flag}`), or point to the module help.
* 3: print the flag details line only when the action has flags; name the default action (or drop `/Action`) in the error context.
* 4: refuse a second registration (CoreError) or make it explicit.
* 5: lock hook registration once the run starts; refuse a second `cli.run()` with a dedicated CoreError.
* 6: see the post-v0.1 options noted with E7 (pending terminal flag checked after each hook call).
* 7: raise a CoreError or a Core event naming the variable (E4).
* 8: dedicated fallback code naming the unresolved variable.

## Status

* Open, deferred after v0.1
