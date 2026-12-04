import {
	Context,
	ToolsActionContext,
	ToolsGlobalsContext,
	ToolsModuleContext,
	ToolsStageContext
} from "@contexts";
import {
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape,
} from "@types";

/**
 * ToolsService
 *
 * Controlled exposure service for runtime tools available in hooks.
 *
 * Responsibilities:
 * - Provide a restricted set of utilities to hook contexts
 * - Scope available tools depending on lifecycle phase
 * - Delegate event emission to EventsManager
 *
 * Scope:
 * - signal emission (all contexts)
 * - message emission (globals/module/action contexts)
 * - event listener registration (globals context only)
 * - future runtime utilities (e.g. setCwd)
 *
 * Context separation:
 * - stageContext:
 *   - signal only
 *   - limited capabilities (pre-runtime phase)
 *
 * - globalsContext:
 *   - signal + message
 *   - addListener (attach output listeners)
 *
 * - moduleContext:
 *   - signal + message
 *
 * - actionContext:
 *   - signal + message
 *
 * Design principles:
 * - Strict capability scoping per lifecycle phase
 * - No direct access to core internals
 * - Thin wrapper over EventsManager
 * - Safe extension surface for future features
 *
 * Notes:
 * - setCwd() is reserved for future implementation (runtime mutation tool)
 * - Additional tools may be injected later (plugin system)
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export class ToolsService {

	/**
	 * Constructor.
	 *
	 * @param ctx - Global execution context
	 */
	private constructor() {
	}

	public static create(): ToolsService {
		return new ToolsService();
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	/**
	 * Tools available in stage hooks.
	 *
	 * Exposes:
	 * - signal emission
	 *
	 * Stage hooks intentionally do not receive message emission capabilities.
	 */
	public stageContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsStageContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: (key, options) => ctx.events.signalTrace(key, options),
				debug: (key, options) => ctx.events.signalDebug(key, options),
				info: (key, options) => ctx.events.signalInfo(key, options),
				warn: (key, options) => ctx.events.signalWarn(key, options),
				throw: (key, options) => ctx.events.signalThrow(key, options),
			},
			events: {
				get: (filter) => ctx.events.getFilteredEvents(filter),
			},
			paths: {
				resolve: (input, options) => ctx.helpers.core.resolvePath(input, options)
			}
		};
	}

	/**
	 * Tools available in globals hooks.
	 *
	 * Includes:
	 * - signal
	 * - message
	 * - addListener (attach output listeners only)
	 *
	 * `addListener()` delegates to the runtime output layer and does not expose
	 * flow or system listener registration.
	 */
	public globalsContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsGlobalsContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: (key, options) => ctx.events.signalTrace(key, options),
				debug: (key, options) => ctx.events.signalDebug(key, options),
				info: (key, options) => ctx.events.signalInfo(key, options),
				warn: (key, options) => ctx.events.signalWarn(key, options),
				throw: (key, options) => ctx.events.signalThrow(key, options),
			},
			message: {
				trace: (key, options) => ctx.events.messageTrace(key, options),
				debug: (key, options) => ctx.events.messageDebug(key, options),
				info: (key, options) => ctx.events.messageInfo(key, options),
				warn: (key, options) => ctx.events.messageWarn(key, options),
				throw: (key, options) => ctx.events.messageThrow(key, options),
			},
			events: {
				get: (filter) => ctx.events.getFilteredEvents(filter),
			},
			outputs: {
				set: (handler, options) => ctx.channels.setOutputListener(handler, options),
				unset: (channel) => ctx.channels.unsetOutputListener(channel),
				reset: () => ctx.channels.resetOutputListeners(),
			},
			paths: {
				resolve: (input, options) => ctx.helpers.core.resolvePath(input, options)
			},
			i18n: {
				text: ctx.i18n.trText.bind(ctx.i18n),
			}
		};
	}

	/**
	 * Tools available in module hooks.
	 *
	 * Includes:
	 * - signal
	 * - message
	 *
	 * This context intentionally mirrors the action-level event API,
	 * without output listener registration.
	 */
	public moduleContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsModuleContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: (key, options) => ctx.events.signalTrace(key, options),
				debug: (key, options) => ctx.events.signalDebug(key, options),
				info: (key, options) => ctx.events.signalInfo(key, options),
				warn: (key, options) => ctx.events.signalWarn(key, options),
				throw: (key, options) => ctx.events.signalThrow(key, options),
			},
			message: {
				trace: (key, options) => ctx.events.messageTrace(key, options),
				debug: (key, options) => ctx.events.messageDebug(key, options),
				info: (key, options) => ctx.events.messageInfo(key, options),
				warn: (key, options) => ctx.events.messageWarn(key, options),
				throw: (key, options) => ctx.events.messageThrow(key, options),
			},
			events: {
				get: (filter) => ctx.events.getFilteredEvents(filter),
			},
			outputs: {
				set: (handler, options) => ctx.channels.setOutputListener(handler, options),
				unset: (channel) => ctx.channels.unsetOutputListener(channel),
				reset: () => ctx.channels.resetOutputListeners(),
			},
			paths: {
				resolve: (input, options) => ctx.helpers.core.resolvePath(input, options)
			},
			i18n: {
				text: ctx.i18n.trText.bind(ctx.i18n),
			}
		};
	}

	/**
	 * Tools available in action hooks.
	 *
	 * Includes:
	 * - signal
	 * - message
	 *
	 * This is the broadest stable hook tool surface currently exposed by the core.
	 */
	public actionContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: (key, options) => ctx.events.signalTrace(key, options),
				debug: (key, options) => ctx.events.signalDebug(key, options),
				info: (key, options) => ctx.events.signalInfo(key, options),
				warn: (key, options) => ctx.events.signalWarn(key, options),
				throw: (key, options) => ctx.events.signalThrow(key, options),
			},
			message: {
				trace: (key, options) => ctx.events.messageTrace(key, options),
				debug: (key, options) => ctx.events.messageDebug(key, options),
				info: (key, options) => ctx.events.messageInfo(key, options),
				warn: (key, options) => ctx.events.messageWarn(key, options),
				throw: (key, options) => ctx.events.messageThrow(key, options),
			},
			events: {
				get: (filter) => ctx.events.getFilteredEvents(filter),
			},
			outputs: {
				set: (handler, options) => ctx.channels.setOutputListener(handler, options),
				unset: (channel) => ctx.channels.unsetOutputListener(channel),
				reset: () => ctx.channels.resetOutputListeners(),
			},
			paths: {
				resolve: (input, options) => ctx.helpers.core.resolvePath(input, options)
			},
			i18n: {
				description: ctx.i18n.trDeclarations.bind(ctx.i18n),
				text: ctx.i18n.trText.bind(ctx.i18n),
			},
			console: {
				trace: ctx.channels.consoleTrace.bind(ctx.channels),
				debug: ctx.channels.consoleDebug.bind(ctx.channels),
				info: ctx.channels.consoleInfo.bind(ctx.channels),
				log: ctx.channels.consoleLog.bind(ctx.channels),
				error: ctx.channels.consoleError.bind(ctx.channels),
				fatal: ctx.channels.consoleFatal.bind(ctx.channels)
			}
		};
	}


	/**
	 * Future extension point:
	 * - Additional tools (plugins, runtime mutation helpers, etc.)
	 */
}
