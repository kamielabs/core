// NOTE:
// - This file defines internal EventsManager dependencies
//   and canonical developer event method projections.
// - Method signatures are derived directly from EventsManager.

// WARNING:
// - Preserve the generic event key and payload constraints.
// - Signal and message methods have distinct lifecycle requirements.
// - Terminal event methods must preserve their throwing semantics.

import type {
	CLISettings,
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

import type {
	ChannelsManager,
	EventsManager,
	I18nManager
} from "@managers";

import type { CoreProviders } from "@providers";
import type { CoreHelpers } from "@helpers";

// -----------------------------------------------------
// EVENTS MANAGER CONTEXT
// -----------------------------------------------------

/**
 * Internal dependency context required by EventsManager.
 *
 * Provides access to execution settings, system providers,
 * Core utilities, channel dispatch and event translation.
 *
 * NOTE:
 * - Output routing remains owned by ChannelsManager.
 * - Event translation remains owned by I18nManager.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type EventsManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {

	/** Core execution settings. */
	settings: CLISettings;

	/** System and utility providers. */
	providers: CoreProviders;

	helpers: {

		/** Shared Core utilities. */
		core: CoreHelpers;
	};

	channels: {

		/** Dispatches runtime events through declared channels. */
		dispatchEvent: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["dispatchEvent"];
	};

	i18n: {

		/** Resolves event message translations. */
		trEvent: I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trEvent"];
	};
};

// -----------------------------------------------------
// DEVELOPER SIGNAL METHODS
// -----------------------------------------------------

/**
 * Emits a custom non-terminal signal at trace level.
 *
 * Available before and after internationalization resolution.
 */
export type SignalTraceHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["signalTrace"];

/**
 * Emits a custom non-terminal signal at debug level.
 *
 * Available before and after internationalization resolution.
 */
export type SignalDebugHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["signalDebug"];

/**
 * Emits a custom non-terminal signal at info level.
 *
 * Available before and after internationalization resolution.
 */
export type SignalInfoHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["signalInfo"];

/**
 * Emits a custom non-terminal signal at warning level.
 *
 * Available before and after internationalization resolution.
 */
export type SignalWarnHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["signalWarn"];

/**
 * Throws a custom terminal signal event.
 *
 * Available before and after internationalization resolution.
 *
 * WARNING:
 * - Throws synchronously and never returns.
 * - Interrupts the current execution flow.
 * - Terminal event dispatch is deferred to Core error handling.
 * - This is not equivalent to console error or fatal output.
 */
export type SignalThrowHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["signalThrow"];

// -----------------------------------------------------
// DEVELOPER MESSAGE METHODS
// -----------------------------------------------------

/**
 * Emits a custom non-terminal translated message
 * at trace level.
 *
 * Requires finalized internationalization facts.
 */
export type MessageTraceHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["messageTrace"];

/**
 * Emits a custom non-terminal translated message
 * at debug level.
 *
 * Requires finalized internationalization facts.
 */
export type MessageDebugHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["messageDebug"];

/**
 * Emits a custom non-terminal translated message
 * at info level.
 *
 * Requires finalized internationalization facts.
 */
export type MessageInfoHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["messageInfo"];

/**
 * Emits a custom non-terminal translated message
 * at warning level.
 *
 * Requires finalized internationalization facts.
 */
export type MessageWarnHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["messageWarn"];

/**
 * Throws a custom terminal message event.
 *
 * WARNING:
 * - Requires finalized internationalization facts.
 * - Throws synchronously and never returns.
 * - Interrupts the current execution flow.
 * - Terminal event dispatch is deferred to Core error handling.
 * - This is not equivalent to console error or fatal output.
 */
export type MessageThrowHookMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["messageThrow"];

// -----------------------------------------------------
// DEVELOPER EVENT QUERY METHODS
// -----------------------------------------------------

/**
 * Retrieves historical runtime events matching
 * optional filter criteria.
 *
 * Available throughout developer hook execution.
 *
 * NOTE:
 * - Active filter criteria are combined using intersection semantics.
 * - Results are returned in chronological emission order.
 *
 * WARNING:
 * - Returned event objects reference the internal runtime history.
 * - Results are not independent immutable snapshots.
 * - Consumers must not mutate returned event objects.
 */
export type GetFilteredEventsMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["getFilteredEvents"];
