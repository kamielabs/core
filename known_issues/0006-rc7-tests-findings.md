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

## Current Workaround

* 1: none needed, the command still fails with exit code 1.
* 2: none needed, the first line of the error is right.
* 3: none needed, wording only.

## Planned Resolution

* 1: report a missing action when the separator comes before it.
* 2: module flag usage hint without the action (`Help: {helpCli} {module} {flag}`), or point to the module help.
* 3: print the flag details line only when the action has flags; name the default action (or drop `/Action`) in the error context.

## Status

* Open, deferred after v0.1
