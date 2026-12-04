// NOTE:
// - This file defines hook-level method exposures for the Events system
// - It does NOT implement logic, only re-exports typed methods from EventsManager
// - Used by ToolsService to expose controlled capabilities to hooks

// WARNING:
// - These types directly mirror EventsManager methods
// - Any change in EventsManager signatures MUST be reflected here

import {
	CLISettings,
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape,
} from "@types"

import { ChannelsManager, EventsManager, I18nManager } from "@managers"
import { CoreProviders } from "@providers";
import { CoreHelpers } from "@helpers";


export type EventsManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	settings: CLISettings;
	providers: CoreProviders,
	helpers: {
		core: CoreHelpers
	},
	channels: { dispatchEvent: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["dispatchEvent"] },
	i18n: { trEvent: I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trEvent"] }
}

/**
 * SignalTraceHookMethod
 *
 * Type alias for EventsManager.signalTrace.
 *
 * Exposed to hooks to emit "trace" level low-level signals.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SignalTraceHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['signalTrace'];

/**
 * SignalDebugHookMethod
 *
 * Type alias for EventsManager.signalDebug.
 *
 * Exposed to hooks to emit "debug" level low-level signals
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SignalDebugHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['signalDebug'];

/**
 * SignalInfoHookMethod
 *
 * Type alias for EventsManager.signalInfo.
 *
 * Exposed to hooks to emit "info" level low-level signals.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SignalInfoHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['signalInfo'];

/**
 * SignalWarnHookMethod
 *
 * Type alias for EventsManager.signalWarn.
 *
 * Exposed to hooks to emit "warning" level low-level signals.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SignalWarnHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['signalWarn'];

/**
 * SignalThrowHookMethod
 *
 * Type alias for EventsManager.signalThrow.
 *
 * Exposed to hooks to emit terminal signal events.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SignalThrowHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['signalThrow'];

/**
 * MessageTraceHookMethod
 *
 * Type alias for EventsManager.messageTrace.
 *
 * Exposed to hooks to emit "trace" level i18n-capable messages.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type MessageTraceHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['messageTrace'];

/**
 * MessageDebugHookMethod
 *
 * Type alias for EventsManager.messageDebug.
 *
 * Exposed to hooks to emit "debug" level i18n-capable messages.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type MessageDebugHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['messageDebug'];

/**
 * MessageInfoHookMethod
 *
 * Type alias for EventsManager.messageInfo.
 *
 * Exposed to hooks to emit "info" level i18n-capable messages.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type MessageInfoHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['messageInfo'];

/**
 * MessageWarnHookMethod
 *
 * Type alias for EventsManager.messageWarn.
 *
 * Exposed to hooks to emit "warning" level i18n-capable messages.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type MessageWarnHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['messageWarn'];

/**
 * MessageThrowHookMethod
 *
 * Type alias for EventsManager.messageThrow.
 *
 * Exposed to hooks to emit terminal i18n-capable messages.
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type MessageThrowHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['messageThrow'];



export type GetFilteredEventsMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['getFilteredEvents'];

