import type {
	ChannelsManager,
	EventsManager
} from "@managers";

import type { CoreProviders } from "@providers";

import type {
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

// -----------------------------------------------------
// CHANNELS MANAGER CONTEXT
// -----------------------------------------------------

/**
 * Internal dependency context required by ChannelsManager.
 *
 * Provides access to event selector resolution and
 * historical event retrieval for output filtering
 * and replay.
 *
 * Event creation, history ownership and flow listener
 * management remain the responsibility of EventsManager.
 */
export type ChannelsManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	events: {

		/** Resolves event selectors to canonical event names. */
		selectorToName: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["selectorToName"];

		/** Retrieves historical events matching replay criteria. */
		getFilteredEvents: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["getFilteredEvents"];
	};

	/** System and utility providers (console output timestamps). */
	providers: CoreProviders;
};

// -----------------------------------------------------
// DEVELOPER OUTPUT LISTENER METHODS
// -----------------------------------------------------

/**
 * Registers or replaces the runtime output listener
 * associated with a selected channel.
 *
 * Supports listener filtering and optional historical
 * event replay.
 *
 * A registered runtime listener takes exclusive precedence
 * over the system listener of the same channel. Output it
 * rejects is discarded, without falling back to the system
 * listener.
 *
 * WARNING:
 * - This impacts global output behavior for the selected channel.
 * - The registration persists beyond the current hook.
 * - A new registration replaces the previous runtime listener.
 * - Returning undefined suppresses native console rendering.
 * - Replay may immediately invoke the registered handler.
 *
 * NOTE:
 * - Channels are reserved for output listeners.
 * - Flow listeners are independent of channel routing.
 */
export type SetOutputListenerMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["setOutputListener"];

/**
 * Removes the runtime output listener associated
 * with a selected channel.
 *
 * Returns whether a runtime listener was removed.
 *
 * WARNING:
 * - This changes subsequent output behavior for the selected channel.
 *
 * NOTE:
 * - Preserves the underlying system listener registration.
 * - The system listener of the same channel becomes active again.
 */
export type UnsetOutputListenerMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["unsetOutputListener"];

/**
 * Removes all registered runtime output listeners.
 *
 * WARNING:
 * - This affects every channel, not only the default channel.
 * - All runtime output listener overrides are removed.
 *
 * NOTE:
 * - System listener registrations are preserved.
 */
export type ResetOutputListenersMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["resetOutputListeners"];

// -----------------------------------------------------
// DEVELOPER CONSOLE METHODS
// -----------------------------------------------------

/**
 * Dispatches a console output at trace level.
 */
export type ConsoleTraceMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleTrace"];

/**
 * Dispatches a console output at debug level.
 */
export type ConsoleDebugMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleDebug"];

/**
 * Dispatches a console output at info level.
 */
export type ConsoleInfoMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleInfo"];

/**
 * Dispatches a console output at info level.
 *
 * Alias of the info-level console method.
 */
export type ConsoleLogMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleLog"];

/**
 * Dispatches a console output at warning level.
 */
export type ConsoleWarnMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleWarn"];

/**
 * Dispatches a console output at error level.
 *
 * WARNING:
 * - This is an output operation, not a terminal event.
 * - The error level alone does not interrupt execution.
 */
export type ConsoleErrorMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleError"];

/**
 * Dispatches a console output at fatal level.
 *
 * WARNING:
 * - This is an output operation, not a terminal event.
 * - The fatal level alone does not terminate the process.
 */
export type ConsoleFatalMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["consoleFatal"];
