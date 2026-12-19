// NOTE:
// - Internationalization is fully resolved before globals hooks.
// - The complete developer tool surface is available from this phase.

// WARNING:
// - Finalized Core runtime facts must not be mutated.
// - Only the active globals draft and application state remain mutable.
// - Output listener changes persist beyond the globals hook.
import type {
	GlobalsManager
} from "@managers";
import type {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	ExtractGlobals,
	RuntimeAppShape,
	RuntimeCoreFacts,
	RuntimeGlobalsDraft,
	RuntimeStageFacts
} from "@types";
import type {
	SnapshotFullContext,
	SetOutputListenerMethod,
	SignalTraceHookMethod,
	SignalDebugHookMethod,
	SignalInfoHookMethod,
	SignalWarnHookMethod,
	SignalThrowHookMethod,
	MessageTraceHookMethod,
	MessageDebugHookMethod,
	MessageInfoHookMethod,
	MessageWarnHookMethod,
	MessageThrowHookMethod,
	ResolvePathHelperMethod,
	GetFilteredEventsMethod,
	UnsetOutputListenerMethod,
	ResetOutputListenersMethod,
	ConsoleTraceMethod,
	ConsoleDebugMethod,
	ConsoleInfoMethod,
	ConsoleLogMethod,
	ConsoleWarnMethod,
	ConsoleErrorMethod,
	ConsoleFatalMethod,
	I18nTextMethod,
	I18nDescriptionMethod,
} from "@contexts";

/**
 * GlobalsHookMethod
 *
 * Type alias for registering a custom globals hook.
 *
 * Mirrors GlobalsManager.customHook method.
 */
export type GlobalsHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = GlobalsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["customHook"]

/**
 * Runtime view available during globals hook execution.
 *
 * NOTE:
 * - Bootstrap and stage contain finalized immutable facts.
 * - Globals contains the active mutable resolution draft.
 * - App contains mutable application-owned state.
 *
 * WARNING:
 * - Runtime view references cannot be replaced.
 * - The globals draft is not a finalized runtime snapshot.
 * - Application-owned state must remain mutable.
 */
export type RuntimeGlobalsContext<
	TApp extends RuntimeAppShape
> = {
	readonly bootstrap: RuntimeCoreFacts;
	readonly stage: RuntimeStageFacts;
	readonly globals: RuntimeGlobalsDraft;
	readonly app: TApp;
};

/**
 * Controlled Core capabilities exposed during
 * globals hook execution.
 *
 * NOTE:
 * - The complete developer tool surface is available.
 * - Internationalization is fully resolved.
 *
 * WARNING:
 * - Tools do not grant direct mutation access to finalized Core runtime facts.
 * - Output listener changes persist beyond the current hook.
 */
export type ToolsGlobalsContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	/** Signal event emission capabilities. */
	signal: {
		trace: SignalTraceHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: SignalDebugHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: SignalInfoHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: SignalWarnHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		throw: SignalThrowHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	/** Translatable message event emission capabilities. */
	message: {
		trace: MessageTraceHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: MessageDebugHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: MessageInfoHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: MessageWarnHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		throw: MessageThrowHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	/** Historical event retrieval capabilities. */
	events: {
		get: GetFilteredEventsMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	/**
	 * Runtime output listener management capabilities.
	 *
	 * WARNING:
	 * - These methods modify global runtime output behavior.
	 * - Listener registrations are not scoped to the current hook.
	 * - Reset affects all channels.
	 */
	outputs: {
		set: SetOutputListenerMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		unset: UnsetOutputListenerMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		reset: ResetOutputListenersMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	/** Path resolution capabilities. */
	paths: {
		resolve: ResolvePathHelperMethod;
	};

	/** Resolved internationalization capabilities. */
	i18n: {
		text: I18nTextMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		description: I18nDescriptionMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};

	/** Text output capabilities through declared channels. */
	console: {
		trace: ConsoleTraceMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: ConsoleDebugMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: ConsoleInfoMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		log: ConsoleLogMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: ConsoleWarnMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		error: ConsoleErrorMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		fatal: ConsoleFatalMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};
};

/**
 * GlobalsHookContext
 *
 * Full context passed to a globals hook.
 *
 * Contains:
 * - resolved global options
 * - runtime facts
 * - tools for side-effects
 * - snapshot of full system state
 */
export type GlobalsHookContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TGlobalOptions = ExtractGlobals<TGlobals>
> = {
	/**
	 * Resolved global options.
	 *
	 * NOTE:
	 * - References the active globals resolution draft.
	 * - Mutations affect subsequent globals finalization.
	 *
	 * WARNING:
	 * - This is not an independent copy of the options.
	 */
	options: TGlobalOptions;

	/**
	 * Runtime view containing finalized Core facts,
	 * the mutable globals draft and application state.
	 */
	runtime: RuntimeGlobalsContext<TApp>;

	/**
	 * Controlled tools for side-effects.
	 */
	tools: ToolsGlobalsContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Fully detached and deeply immutable snapshot
	 * of Core declarations and effective configuration.
	 */
	snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;
};

/**
 * GlobalsHook
 *
 * Definition of a globals hook function.
 *
 * Executed after:
 * - global options resolution
 * - environment variable parsing
 * - CLI flag parsing
 * - before runtime globals are frozen as the final resolved snapshot
 *
 * Notes:
 * - Can be sync or async
 * - Finalized Core facts cannot be mutated
 * - Globals and application state remain mutable
 */
export type GlobalsHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TGlobalOptions = ExtractGlobals<TGlobals>
> = (
	ctx: GlobalsHookContext<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp,
		TGlobalOptions
	>
) => void | Promise<void>;
