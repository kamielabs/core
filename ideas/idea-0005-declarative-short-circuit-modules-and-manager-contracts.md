# IDEA-0005 - Declarative Short-Circuit Modules and Manager Contracts

## Status

Draft / Idea

Post-v0.1 architectural exploration.

Not validated. No implementation decision or target version assigned yet.

The two proposals below are independent candidates for future RFCs. Neither changes the frozen RC5 functional scope.

---

## Summary

Remove builtin-specific execution routing from the Core parser by introducing declarative global-triggered modules, and investigate a narrower dependency model between managers through explicitly registered callbacks.

Both ideas follow the same principle: Core components should depend on explicit, deterministic contracts rather than special cases or unnecessarily broad knowledge of other components.

---

## Part I - Declarative Short-Circuit Modules

### Problem

A normal global option configures a value. It is not an executable module and does not normally select an action.

However, the builtin help and version features currently exist as both globals and modules:

| Global flags | Module |
| --- | --- |
| `--help`, `-h` | `help` |
| `--version`, `-v` | `version` |

The Core currently gives these flags special routing behavior: they bypass ordinary module/action selection and route execution to their corresponding builtin module.

This works, but the routing capability is tied to specific builtin features instead of being expressed as a generic declaration.

### Initial Direction

Introduce a global option variant containing a `module` property. When present, this property declares an embedded module restricted to a `defaultAction`.

The canonical module name is derived from the triggering long flag (`--help` becomes `help`). The presence of `module` identifies a short-circuit global; no hardcoded list of builtin names is required.

Illustrative declaration only (not a final TypeScript contract):

```ts
help: {
    env: "_NODE_CLI_HELP",
    default: false,
    description: "Show help",
    cli: [{ long: "help", short: "h", value: true }],
    module: {
        description: "Display help information",
        defaultAction: {
            __defaultAction__: {
                description: "Show help"
            }
        }
    }
}
```

The existing help action options, argument hints and action implementation are omitted here for brevity; they must remain supported.

### Execution Model

```text
Global flag recognition
    -> resolve global declaration
    -> ordinary global: resolve value and continue parsing
    -> global with module: select embedded default-action module
        -> apply generic short-circuit routing
        -> execute through the normal applicable runtime/action lifecycle
```

The parser should recognize the declaration rather than compare against `help` or `version`. The embedded module must participate in deterministic declaration construction, indexing and validation before execution. No dynamic module creation or mutation of resolved declarations is intended.

The short circuit concerns routing, not an unrestricted bypass of runtime initialization, validation or terminal-event semantics.

Review the existing single-action/default-action module model at the same time. In the current types, `SingleActionModule` and `DefaultActionModule` are distinct concepts; verify the intended `singleModule.defaultAction` relationship rather than assuming it is already a supported shape.

### Builtin Configuration

Help and version should become builtin declarations using the generic mechanism, not privileged parser branches.

Preserve the default prohibition on overwriting builtin elements with ordinary custom declarations. Consider dedicated, explicit methods for replacing builtin help/version behavior, with validation of both the global and its associated module.

A complementary option is to allow selected builtin features (including their globals and modules) to be disabled through `CLISettings`. Names, configuration shape and override lifecycle remain open.

### Open Questions

* How is the canonical long flag selected if a global declares multiple CLI flags? Should executable globals require exactly one canonical long flag, with short flags and aliases as alternative triggers?
* How are collisions with ordinary module names, other globals and aliases rejected?
* What happens when several short-circuit flags appear in one invocation? Preserve existing behavior first, then define explicit precedence or conflict rules.
* Which tokens are consumed and which are forwarded to the default action? Preserve help targets, action flags, arguments, and existing help/version invocation forms.
* Does the global still resolve a value or environment variable, and can an environment value trigger execution, or only an explicit CLI flag?
* Is the derived module available as a normal named module as well as a flag-triggered module? How is it exposed in help, snapshots and typed hook declarations?
* How are embedded action implementations/hooks registered and typed? How do they participate in existing builtin/custom declarations and i18n?
* How should explicit builtin replacement and disabling work without leaving orphan globals, modules, hooks, indexes or translation entries?
* Which remaining builtin-specific branches exist elsewhere? Audit before claiming that all builtin-specific Core behavior has been removed.

### Validation Direction

* Preserve existing help/version behavior, including long and short flags and named module invocations where currently supported.
* Verify ordinary globals and ordinary module parsing remain unchanged.
* Test a custom short-circuit global/module without adding a parser exception.
* Cover collisions, competing triggers, forwarded arguments, lifecycle ordering and explicit builtin replacement/disabling if introduced.
* Verify type inference and deterministic indexes in a real consumer project.

---

## Part II - Manager Dependency Reduction Through Registered Contracts

### Problem

EventsManager and ChannelsManager currently carry seven generic parameters:

```text
TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
```

Their own primary domains are events and channels. The broader generic dependency is propagated by manager context projections.

In the Prep-RC5 snapshot, `EventsManagerContext` exposes `I18nManager["trEvent"]` and `ChannelsManager["dispatchEvent"]`. `ChannelsManagerContext` in turn projects `EventsManager["selectorToName"]` and `EventsManager["getFilteredEvents"]`.

This preserves signature consistency but spreads the complete I18nManager generic signature through the event/channel subsystem and downstream hook/tool contexts. The actual dependency on i18n is a synchronous event translation operation.

### Initial Direction

Introduce a narrow translation listener/resolver contract owned by the event subsystem. I18nManager registers its own bound `trEvent()` implementation during an appropriate initialization phase.

```text
Initialization:
I18nManager -> register event translation resolver -> EventsManager

Execution:
EventsManager -> invoke registered resolver -> resolved event message
              -> existing event delivery pipeline -> ChannelsManager
```

The contract should be expressed independently of the full I18nManager class signature and retain the necessary event key and placeholder typing. Its exact TypeScript signature must be derived from the real `trEvent()` call and verified during design.

Illustrative API only:

```ts
// During an agreed initialization phase:
events.setTranslationResolver(this.trEvent.bind(this));
```

This is a single request/response capability, not a broadcast output listener or a new runtime event. Translation remains synchronous and occurs before event delivery. Signals, which do not require message translation, retain their existing behavior.

### Expected Dependency Shape

```text
I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
    -> narrow event translation contract

EventsManager<TEvents, TChannels>
    <-> ChannelsManager<TEvents, TChannels>
```

The reduction from seven to two generics is a hypothesis to validate, not an established result. Removing the direct i18n projection appears to remove the main source of propagation; remaining signatures, contexts, legacy references and hook exposures must be checked before confirming it.

I18nManager may still need all seven generics. The root Context can remain fully typed and cyclic; this idea does not require redesigning its entire architecture.

A narrower explicit callable projection may also achieve the generic reduction without registration. Compare this simpler alternative against self-registration before selecting a design.

### Lifecycle and Determinism

* Register the resolver during a defined initialization/setup phase, before it is required.
* Preserve early bootstrap event behavior: inspect when event messages can be emitted before i18n is initialized or resolved, and define the equivalent fallback/readiness contract.
* Prefer one canonical resolver rather than multiple competing callbacks. Define duplicate and missing registration behavior explicitly.
* Freeze the resolved wiring for the execution; no runtime replacement, dynamic language changes or arbitrary listener registration through application hooks.
* Preserve existing message resolution, event history, replay, output routing, terminal exception propagation and failure semantics.
* Avoid implicit initialization ordering, hidden global state and a generic service locator/event bus.

### Unit Testing Direction

A narrow resolver contract would let EventsManager tests inject a deterministic translation implementation without constructing a complete I18nManager and its seven-generic context.

ChannelsManager tests should likewise need only the event lookup/history capabilities they consume, rather than unrelated application declarations.

Evaluate this alongside the planned `createForTests()` factories. Test wiring must use the same production contracts rather than introduce alternative runtime behavior.

### Broader Exploration

If the first case proves beneficial, review other inter-manager dependencies individually. Managers or tools could register narrowly defined capabilities with their consumers during initialization where this genuinely removes unnecessary type coupling.

Do not mechanically replace every direct method call with a listener. A direct, explicitly typed dependency remains appropriate when it is already narrow and clear. Registration is useful only when its reduction in coupling and testing cost outweighs additional lifecycle complexity.

Possible scope: incremental migration or a dedicated future architectural evolution, to be decided after validation of the initial case.

### Open Questions

* What is the smallest translation contract preserving event typing and current behavior?
* Which early messages need translation before registration or language resolution?
* Who owns registration, readiness checks and freezing of the binding?
* Can EventsManager and ChannelsManager actually be reduced to two generics, including their projected methods, context aliases and ToolsService bindings?
* Would a narrow explicit context contract deliver the same result with less initialization complexity?
* Which other manager dependencies genuinely benefit from this pattern?

---

## Non-Goals

* No new features or architecture changes during RC5 stabilization.
* No change to the frozen v0.1.0 release scope.
* No dynamic runtime declaration or language mutation.
* No generic plugin system, service locator or universal inter-manager event bus introduced by default.
* No relaxation of builtin overwrite restrictions through ordinary custom declarations.
* No removal of generics solely to reduce their number; type safety and contract clarity remain mandatory.

---

## Long-Term Vision

Core should expose generic declarative mechanisms rather than builtin-specific exceptions, and components should depend on the smallest explicit contracts that express their real responsibilities.

This supports deterministic execution, isolated unit tests and predictable integration for both human developers and agents in WSC and Stars.

---

## Reference Snapshot

Prep-RC5 merge: `4805dc7a211502de6dfa9de99531c5d58eea0df9`.

Relevant source areas: `data/30-GlobalsBuiltins.ts`, `data/40-ModulesBuiltins.ts`, `types/70-ModulesTypes.ts`, `managers/50-ParserManager.ts`, `contexts/10-EventsContext.ts`, `contexts/01-ChannelsContext.ts`, `managers/01-EventsManager.ts`, and `managers/40-I18nManager.ts` under `projects/core/ts/lib/`.

The snapshot predates the local post-merge I18nHelpers cleanup. No implementation is included in this Idea.
