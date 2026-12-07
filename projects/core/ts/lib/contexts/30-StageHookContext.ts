// NOTE:
// - Stage hooks execute before internationalization resolution.
// - The stage draft and application state remain mutable.

// WARNING:
// - Translation-dependent capabilities must not be exposed at this phase.
// - Finalized bootstrap facts must not be mutated.
import {
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	ParsedOptionValue,
	RuntimeAppShape,
	RuntimeCoreFacts,
	RuntimeStageDraft
} from "@types";

import {
	GetFilteredEventsMethod,
	ResolvePathHelperMethod,
	SignalDebugHookMethod,
	SignalInfoHookMethod,
	SignalThrowHookMethod,
	SignalTraceHookMethod,
	SignalWarnHookMethod,
	SnapshotFullContext
} from "@contexts";

import { StagesManager } from "@managers";

// NOTE:
// - Tool availability is determined by runtime lifecycle compatibility.
// - Phase-specific tool contexts remain intentionally independent.
// - ToolsService delegates capabilities to their owning Core components.

// WARNING:
// - Do not expose translation-dependent tools before i18n resolution.
// - Do not introduce business or manager logic into tool bindings.
// - Tool bindings must preserve the original method contracts.
export type ToolsStageContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	/**
	 * Emit a signal event.
	 *
	 * Supports informational, diagnostic and terminal events.
	 */
	signal: {
		trace: SignalTraceHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: SignalDebugHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: SignalInfoHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: SignalWarnHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		throw: SignalThrowHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	events: {
		get: GetFilteredEventsMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	paths: {
		resolve: ResolvePathHelperMethod;
	}
};

/**
 * Runtime view available during stage hook execution.
 *
 * Bootstrap facts are immutable.
 * Stage and application state remain mutable.
 *
 * Runtime references cannot be replaced.
 */
export type RuntimeStageContext<
	TApp extends RuntimeAppShape
> = {
	readonly bootstrap: RuntimeCoreFacts;
	readonly stage: RuntimeStageDraft;
	readonly app: TApp;
};

/**
 * Full context passed to a stage hook.
 *
 * Contains typed stage options, runtime state,
 * controlled tools and a snapshot of Core declarations.
 */
export type StageHookContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TOptions = Record<string, ParsedOptionValue>
> = {
	/**
	 * Resolved stage options.
	 *
	 * Keys are inferred from declarations.
	 * Values are runtime-resolved and type-widened.
	 */
	options: TOptions;

	/**
	 * Controlled tools for emitting events and performing side-effects.
	 */
	tools: ToolsStageContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Runtime context containing immutable bootstrap facts,
	 * mutable stage state and application-owned state.
	 */
	runtime: RuntimeStageContext<TApp>;

	/**
	 * Full snapshot of Core declaration dictionaries.
	 */
	snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;
};

/**
 * Stage hook executed after initial option resolution
 * and core invariant validation, but before stage finalization.
 *
 * Supports synchronous and asynchronous execution.
 *
 * The hook may initialize application-owned runtime state
 * and access the mutable stage draft.
 * Final stage facts are frozen after hook completion.
 */
export type StageHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TOptions = Record<string, ParsedOptionValue>
> = (
	ctx: StageHookContext<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp,
		TOptions
	>
) => void | Promise<void>;

/**
 * Method exposed to override builtin default stage configuration.
 *
 * Overrides are applied to the cloned stage declaration
 * before environment and option resolution.
 */
export type StagesDefaultHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	StagesManager<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>["overrideDefaultStage"];

/**
 * Method to register a hook on a builtin stage.
 *
 * Option types include builtin declarations and custom
 * extensions of the selected builtin stage.
 */
export type StagesBuiltinHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	StagesManager<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>["registerBuiltinStageHook"];

/**
 * Method to register a hook on a custom stage.
 *
 * Builtin stages are excluded from this registration domain.
 * Option types are inferred from the custom stage declaration.
 */
export type StagesCustomHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	StagesManager<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>["registerCustomStageHook"];
