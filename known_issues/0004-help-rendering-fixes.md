# Help Rendering Fixes

## Summary

Two small output defects, both already decided, to fix before v0.1.0.

### 1. `valueHint` is decorated in some help views

`valueHint` is free text and must be rendered verbatim: the declaration carries its own convention (`<required>`, `[optional]`, or any other style) and Core never adds decoration.

Today the inline renderer adds brackets, the other renderers do not:

* `lib/data/modules/help/shared/renderFlagInline.ts:17`, `:24`, `:43`: `=<${valueHint}>` (used by `help -G` and `help --global=...`)
* `lib/data/modules/help/shared/renderFlag.ts:11` and `renderFullAction.ts:23`: `=${valueHint}`

Effect: a hint declared as `"<DIR>"` shows `--flag=<DIR>` in action help but `--flag=<<DIR>>` in globals help. Core's own builtins declare bracketed hints (`"<STAGE_ENV_VAR>"`, `lib/data/40-ModulesBuiltins.ts`).

### 2. Typo in a builtin event template

`lib/data/events/ModulesEvents.ts:97`: `"hook for module/action {module}/{action} doesn't exit"` instead of `"doesn't exist"`.

## Current Workaround

* Declare global `valueHint` values without brackets.
* None needed for the typo.

## Planned Resolution

* `renderFlagInline` prints `=${valueHint}` like the other renderers, plus a help test covering a bracketed hint in globals and action help.
* Fix the template.

## Status

* Resolved in v0.1.0-rc.7: `renderFlagInline` prints `valueHint` verbatim, template fixed (tests `00022.help-value-hints`, `00002.integration-error-1`)
