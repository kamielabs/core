import type {
	Context,
	ToolsActionContext,
	ToolsGlobalsContext,
	ToolsModuleContext,
	ToolsStageContext
} from "@contexts";

import type {
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

/**
 * Developer hook tools exposure service.
 *
 * Constructs the tool surface available during each
 * Core runtime phase.
 *
 * Stage hooks receive capabilities that do not require
 * finalized internationalization.
 *
 * Globals, module and action hooks receive the complete
 * developer tool surface.
 *
 * NOTE:
 * - Tool availability is determined by runtime lifecycle
 *   compatibility, not by assumed application usage.
 * - Phase-specific tool contexts remain intentionally independent.
 * - All tools are directly bound to their owning Core components.
 *
 * WARNING:
 * - Do not expose translation-dependent tools before i18n resolution.
 * - Do not implement event, translation, output routing or
 *   path resolution logic within this service.
 * - Do not introduce business or manager logic into tool bindings.
 * - Tool bindings must preserve the original method contracts.
 */
export class ToolsService {

	private constructor() { }

	public static create(): ToolsService {
		return new ToolsService();
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	// -----------------------------------------------------
	// STAGE TOOLS
	// -----------------------------------------------------

	/**
	 * Constructs the tools available during stage hook execution.
	 *
	 * Internationalization has not been resolved yet.
	 */
	public stageContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsStageContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: ctx.events.signalTrace.bind(ctx.events),
				debug: ctx.events.signalDebug.bind(ctx.events),
				info: ctx.events.signalInfo.bind(ctx.events),
				warn: ctx.events.signalWarn.bind(ctx.events),
				throw: ctx.events.signalThrow.bind(ctx.events),
			},
			events: {
				get: ctx.events.getFilteredEvents.bind(ctx.events),
			},
			paths: {
				resolve: ctx.helpers.core.resolvePath.bind(ctx.helpers.core),
			},
		};
	}

	// -----------------------------------------------------
	// GLOBALS TOOLS
	// -----------------------------------------------------

	/**
	 * Constructs the tools available during globals hook execution.
	 *
	 * Internationalization is fully resolved.
	 * Runtime output listener management and console
	 * output capabilities are available.
	 */
	public globalsContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsGlobalsContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: ctx.events.signalTrace.bind(ctx.events),
				debug: ctx.events.signalDebug.bind(ctx.events),
				info: ctx.events.signalInfo.bind(ctx.events),
				warn: ctx.events.signalWarn.bind(ctx.events),
				throw: ctx.events.signalThrow.bind(ctx.events),
			},
			message: {
				trace: ctx.events.messageTrace.bind(ctx.events),
				debug: ctx.events.messageDebug.bind(ctx.events),
				info: ctx.events.messageInfo.bind(ctx.events),
				warn: ctx.events.messageWarn.bind(ctx.events),
				throw: ctx.events.messageThrow.bind(ctx.events),
			},
			events: {
				get: ctx.events.getFilteredEvents.bind(ctx.events),
			},
			outputs: {
				set: ctx.channels.setOutputListener.bind(ctx.channels),
				unset: ctx.channels.unsetOutputListener.bind(ctx.channels),
				reset: ctx.channels.resetOutputListeners.bind(ctx.channels),
			},
			paths: {
				resolve: ctx.helpers.core.resolvePath.bind(ctx.helpers.core),
			},
			i18n: {
				text: ctx.i18n.trText.bind(ctx.i18n),
				description: ctx.i18n.trDeclarations.bind(ctx.i18n),
			},
			console: {
				trace: ctx.channels.consoleTrace.bind(ctx.channels),
				debug: ctx.channels.consoleDebug.bind(ctx.channels),
				info: ctx.channels.consoleInfo.bind(ctx.channels),
				log: ctx.channels.consoleLog.bind(ctx.channels),
				warn: ctx.channels.consoleWarn.bind(ctx.channels),
				error: ctx.channels.consoleError.bind(ctx.channels),
				fatal: ctx.channels.consoleFatal.bind(ctx.channels),
			},
		};
	}

	// -----------------------------------------------------
	// MODULE TOOLS
	// -----------------------------------------------------

	/**
	 * Constructs the tools available during module hook execution.
	 *
	 * Exposes the complete developer tool surface.
	 */
	public moduleContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsModuleContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: ctx.events.signalTrace.bind(ctx.events),
				debug: ctx.events.signalDebug.bind(ctx.events),
				info: ctx.events.signalInfo.bind(ctx.events),
				warn: ctx.events.signalWarn.bind(ctx.events),
				throw: ctx.events.signalThrow.bind(ctx.events),
			},
			message: {
				trace: ctx.events.messageTrace.bind(ctx.events),
				debug: ctx.events.messageDebug.bind(ctx.events),
				info: ctx.events.messageInfo.bind(ctx.events),
				warn: ctx.events.messageWarn.bind(ctx.events),
				throw: ctx.events.messageThrow.bind(ctx.events),
			},
			events: {
				get: ctx.events.getFilteredEvents.bind(ctx.events),
			},
			outputs: {
				set: ctx.channels.setOutputListener.bind(ctx.channels),
				unset: ctx.channels.unsetOutputListener.bind(ctx.channels),
				reset: ctx.channels.resetOutputListeners.bind(ctx.channels),
			},
			paths: {
				resolve: ctx.helpers.core.resolvePath.bind(ctx.helpers.core),
			},
			i18n: {
				text: ctx.i18n.trText.bind(ctx.i18n),
				description: ctx.i18n.trDeclarations.bind(ctx.i18n),
			},
			console: {
				trace: ctx.channels.consoleTrace.bind(ctx.channels),
				debug: ctx.channels.consoleDebug.bind(ctx.channels),
				info: ctx.channels.consoleInfo.bind(ctx.channels),
				log: ctx.channels.consoleLog.bind(ctx.channels),
				warn: ctx.channels.consoleWarn.bind(ctx.channels),
				error: ctx.channels.consoleError.bind(ctx.channels),
				fatal: ctx.channels.consoleFatal.bind(ctx.channels),
			},
		};
	}

	// -----------------------------------------------------
	// ACTION TOOLS
	// -----------------------------------------------------

	/**
	 * Constructs the tools available during action execution.
	 *
	 * Used by before-action, action and after-action hooks.
	 * Exposes the complete developer tool surface.
	 */
	public actionContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): ToolsActionContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return {
			signal: {
				trace: ctx.events.signalTrace.bind(ctx.events),
				debug: ctx.events.signalDebug.bind(ctx.events),
				info: ctx.events.signalInfo.bind(ctx.events),
				warn: ctx.events.signalWarn.bind(ctx.events),
				throw: ctx.events.signalThrow.bind(ctx.events),
			},
			message: {
				trace: ctx.events.messageTrace.bind(ctx.events),
				debug: ctx.events.messageDebug.bind(ctx.events),
				info: ctx.events.messageInfo.bind(ctx.events),
				warn: ctx.events.messageWarn.bind(ctx.events),
				throw: ctx.events.messageThrow.bind(ctx.events),
			},
			events: {
				get: ctx.events.getFilteredEvents.bind(ctx.events),
			},
			outputs: {
				set: ctx.channels.setOutputListener.bind(ctx.channels),
				unset: ctx.channels.unsetOutputListener.bind(ctx.channels),
				reset: ctx.channels.resetOutputListeners.bind(ctx.channels),
			},
			paths: {
				resolve: ctx.helpers.core.resolvePath.bind(ctx.helpers.core),
			},
			i18n: {
				text: ctx.i18n.trText.bind(ctx.i18n),
				description: ctx.i18n.trDeclarations.bind(ctx.i18n),
			},
			console: {
				trace: ctx.channels.consoleTrace.bind(ctx.channels),
				debug: ctx.channels.consoleDebug.bind(ctx.channels),
				info: ctx.channels.consoleInfo.bind(ctx.channels),
				log: ctx.channels.consoleLog.bind(ctx.channels),
				warn: ctx.channels.consoleWarn.bind(ctx.channels),
				error: ctx.channels.consoleError.bind(ctx.channels),
				fatal: ctx.channels.consoleFatal.bind(ctx.channels),
			},
		};
	}
}
