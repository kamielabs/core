// NOTE:
// - This file defines the final execution hook context (action-level)
// - This is the MOST complete and stable hook context in the system
// - Used for actual business logic execution

// WARNING:
// - All properties are guaranteed to be present (fully resolved runtime)
// - This is the ONLY hook level where the full runtime is accessible
// - No direct mutation of runtime state is allowed

import {
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	ParsedOptionValue,
	RuntimeAppShape,
	RuntimeCoreEvent,
	RuntimeFullFacts
} from "@types";

import {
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
	UnsetOutputListenerMethod
} from "@contexts";

import { ChannelsManager, I18nManager, ModulesManager } from "@managers";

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
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerCustomActionHook"];

export type BeforeActionHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["registerBeforeActionHook"]

export type AfterActionHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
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
 * ToolsActionContext
 *
 * Controlled side-effect API exposed to action hooks.
 *
 * These tools are the ONLY allowed mutation surface.
 */
// export type ToolsActionContext<
// 	TEvents extends CoreEventsShape,
// 	TStages extends CoreStagesShape,
// 	TGlobals extends CoreGlobalsShape,
// 	TModules extends CoreModulesShape,
// 	TTranslations extends CoreTranslationsShape
// > = {
// 	/**
// 	 * Emit a signal event.
// 	 */
// 	signal: EmitSignalHookMethod<TEvents, TStages, TGlobals, TModules, TTranslations>;
//
// 	/**
// 	 * Emit a user-facing message.
// 	 */
// 	message: EmitMessageHookMethod<TEvents, TStages, TGlobals, TModules, TTranslations>;
// }
export type ToolsActionContext<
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
	 */
	signal: {
		trace: SignalTraceHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: SignalDebugHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: SignalInfoHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: SignalWarnHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		throw: SignalThrowHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};
	/**
	 * Emit a user-facing message.
	 */
	message: {
		trace: MessageTraceHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		debug: MessageDebugHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		info: MessageInfoHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		warn: MessageWarnHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		throw: MessageThrowHookMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};
	events: {
		get: GetFilteredEventsMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};
	outputs: {
		set: SetOutputListenerMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		unset: UnsetOutputListenerMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
		reset: ResetOutputListenersMethod<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	};
	paths: {
		resolve: ResolvePathHelperMethod;
	}
	i18n: {
		description: I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trDeclarations"];
		text: I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trText"];
	};
	console: {
		trace: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleTrace"];
		debug: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleDebug"];
		info: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleInfo"];
		log: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleLog"];
		error: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleError"];
		fatal: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleFatal"];
	}
}

export type LiveActionContext = {
	events: RuntimeCoreEvent<string>[]
}

/**
 * ActionHook
 *
 * Definition of an action hook function.
 *
 * This is the final execution layer of the CLI.
 *
 * Characteristics:
 * - Fully resolved context (no optional fields)
 * - Full runtime access (read-only)
 * - Controlled side-effects via tools
 *
 * Context contains:
 * - options: resolved action options
 * - tools: side-effect API
 * - runtime: full runtime facts
 * - snapshot: full system snapshot
 */
export type ActionHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TOptions = Record<string, ParsedOptionValue>
> = (ctx: {
	/**
	 * Resolved action options.
	 */
	options: TOptions;

	args: readonly string[];
	/**
	 * Controlled tools for side-effects.
	 */
	tools: ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Complete immutable Core runtime facts
	 * and mutable application-owned state.
	 */
	runtime: RuntimeFullContext<TApp>;

	/**
	 * Full system snapshot.
	 */
	snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;

	live: LiveActionContext;
}) => void | Promise<void>;

export type RuntimeHook<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
> = (ctx: {
	tools: ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	runtime: RuntimeFullContext<TApp>;
	snapshot: SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules>;
	live: LiveActionContext;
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
	TGlobals extends CoreGlobalsShape,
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
