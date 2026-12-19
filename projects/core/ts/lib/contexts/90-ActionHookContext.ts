// NOTE:
// - This file defines the final execution hook contexts.
// - Before-action, action and after-action hooks share the complete tool surface.

// WARNING:
// - All Core runtime facts are finalized and immutable.
// - Application-owned runtime state remains mutable.
// - Output listener changes affect subsequent execution hooks.
import type {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	DeepReadonly,
	ParsedOptionValue,
	RuntimeAppShape,
	RuntimeCoreEvent,
	RuntimeFullFacts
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
	I18nDescriptionMethod
} from "@contexts";

import type { ModulesManager } from "@managers";

/**
 * ModulesActionHookMethod
 *
 * Type alias for registering a custom action hook.
 *
 * Mirrors ModulesManager.registerCustomActionHook.
 */
export type ModulesActionHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerCustomActionHook"];

export type BeforeActionHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerBeforeActionHook"]

export type AfterActionHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerAfterActionHook"]

/**
 * Complete runtime view available during action execution.
 *
 * All Core runtime facts are finalized and immutable.
 * Application-owned state remains mutable.
 *
 * Runtime references cannot be replaced.
 */
export type RuntimeFullContext<
	TApp extends RuntimeAppShape
> = RuntimeFullFacts & {
	readonly app: TApp;
};

/**
 * Complete controlled Core capabilities exposed
 * during action-level execution.
 *
 * NOTE:
 * - Before-action, action and after-action hooks
 *   share the same developer tool surface.
 *
 * WARNING:
 * - All Core runtime facts are finalized and immutable.
 * - Application-owned state remains mutable.
 * - Output listener changes affect subsequent execution.
 */
export type ToolsActionContext<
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
 * Immutable event history captured before action execution.
 *
 * NOTE:
 * - Shared by before-action, action and after-action hooks.
 * - Event data is cloned and frozen by EventsManager.
 *
 * WARNING:
 * - This is a captured event history, not a continuously
 *   updated view of the internal event registry.
 * - Neither the event collection nor its contents
 *   may be mutated.
 */
export type LiveActionContext = DeepReadonly<{
	events: RuntimeCoreEvent<string>[];
}>;

/**
 * Developer hook responsible for the selected action execution.
 *
 * Supports synchronous and asynchronous execution.
 *
 * NOTE:
 * - All Core runtime resolution phases are complete.
 * - Shares common execution capabilities with before-action
 *   and after-action hooks.
 * - Provides specifically typed action options and arguments.
 *
 * WARNING:
 * - Finalized options, arguments and Core facts are immutable.
 * - Application-owned runtime state remains mutable.
 */
export type ActionHook<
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
	 * Final resolved action options.
	 *
	 * NOTE:
	 * - References finalized module runtime facts.
	 *
	 * WARNING:
	 * - Action options are immutable at this phase.
	 */
	readonly options: Readonly<TOptions>;

	readonly args: readonly string[];
	/**
	 * Controlled tools for side-effects.
	 */
	readonly tools: ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Complete immutable Core runtime facts
	 * and mutable application-owned state.
	 */
	readonly runtime: RuntimeFullContext<TApp>;

	/**
	 * Full system snapshot.
	 */
	readonly snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;

	readonly live: LiveActionContext;
}) => void | Promise<void>;

/**
 * Transversal execution hook used before or after
 * the selected action.
 *
 * NOTE:
 * - Independent of the selected module and action.
 * - Shares the common action execution context.
 * - Has access to the complete developer tool surface.
 *
 * WARNING:
 * - Core runtime facts and captured event history are immutable.
 * - Application-owned runtime state remains mutable.
 */
export type RuntimeHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
> = (ctx: {
	readonly tools: ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	readonly runtime: RuntimeFullContext<TApp>;
	readonly snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;
	readonly live: LiveActionContext;
}) => void | Promise<void>;

/**
 * RuntimeActionHook
 *
 * Generic fallback type for action hooks with dynamic options.
 *
 * Used when no specific option typing is required.
 */
export type RuntimeActionHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = ActionHook<
	TEvents,
	TChannels,
	TStages,
	TGlobals,
	TModules,
	TTexts,
	TApp,
	Record<string, ParsedOptionValue>
>;
