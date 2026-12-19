// NOTE:
// - Module hooks execute before module runtime facts are finalized.
// - The complete developer tool surface is available.
// - All hook payload properties are guaranteed to be provided.

// WARNING:
// - Finalized Core runtime facts must not be mutated.
// - Only the active module draft and application state remain mutable.
// - Output listener changes persist beyond the module hook.
import type {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	ParsedOptionValue,
	RuntimeAppShape,
	RuntimeCoreFacts,
	RuntimeGlobalsFacts,
	RuntimeModuleDraft,
	RuntimeStageFacts
} from "@types";
import type {
	GetFilteredEventsMethod,
	MessageDebugHookMethod,
	MessageInfoHookMethod,
	MessageThrowHookMethod,
	MessageTraceHookMethod,
	MessageWarnHookMethod,
	ResetOutputListenersMethod,
	ResolvePathHelperMethod,
	SetOutputListenerMethod,
	SignalDebugHookMethod,
	SignalInfoHookMethod,
	SignalThrowHookMethod,
	SignalTraceHookMethod,
	SignalWarnHookMethod,
	SnapshotFullContext,
	UnsetOutputListenerMethod,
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
import type { ModulesManager } from "@managers";

/**
 * ModulesHookMethod
 *
 * Type alias for registering a custom module hook.
 *
 * Mirrors ModulesManager.registerCustomModuleHook.
 */
export type ModulesHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerCustomModuleHook"];

/**
 * Controlled Core capabilities exposed during
 * module hook execution.
 *
 * NOTE:
 * - The complete developer tool surface is available.
 * - Internationalization is fully resolved.
 *
 * WARNING:
 * - Tools do not grant direct mutation access
 *   to finalized Core runtime facts.
 * - Output listener changes persist beyond the current hook.
 */
export type ToolsModuleContext<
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
 * Runtime view available during module hook execution.
 *
 * NOTE:
 * - Bootstrap, stage and globals contain finalized immutable facts.
 * - Module contains the active mutable resolution draft.
 * - App contains mutable application-owned state.
 *
 * WARNING:
 * - Runtime view references cannot be replaced.
 * - The module draft is not a finalized runtime snapshot.
 * - Application-owned state must remain mutable.
 */
export type RuntimeModuleContext<
	TApp extends RuntimeAppShape
> = {
	readonly bootstrap: RuntimeCoreFacts;
	readonly stage: RuntimeStageFacts;
	readonly globals: RuntimeGlobalsFacts;
	readonly module: RuntimeModuleDraft;
	readonly app: TApp;
};

/**
 * Developer hook executed during module resolution,
 * before module and action runtime facts are finalized.
 *
 * Supports synchronous and asynchronous execution.
 *
 * NOTE:
 * - All hook context properties are provided.
 * - The active module draft remains mutable.
 * - Application-owned runtime state remains mutable.
 *
 * WARNING:
 * - Finalized Core runtime facts must not be mutated.
 * - Module draft mutations affect subsequent finalization.
 */
export type ModuleHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TOptions = Record<string, ParsedOptionValue>
> = (ctx: {
	/**
	 * Resolved module options.
	 *
	 * NOTE:
	 * - References the active module draft options.
	 * - Mutations affect subsequent module finalization.
	 *
	 * WARNING:
	 * - This is not an independent copy of the options.
	 */
	options: TOptions;

	/**
	 * Controlled tools for side-effects.
	 */
	tools: ToolsModuleContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Runtime view containing finalized Core facts,
	 * the mutable module draft and application state.
	 */
	runtime: RuntimeModuleContext<TApp>;

	/**
	 * Fully detached and deeply immutable snapshot
	 * of Core declarations and effective configuration.
	 */
	snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;
}) => void | Promise<void>;
