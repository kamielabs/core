import { ChannelsManager, EventsManager } from "@managers";
import { CLISettings, CoreChannelsShape, CoreEventsShape, CoreGlobalsShape, CoreModulesShape, CoreStagesShape, CoreTextsShape, RuntimeAppShape } from "@types";

export type ChannelsManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	settings: CLISettings;
	events: {
		selectorToName: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["selectorToName"];
		getFilteredEvents: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["getFilteredEvents"];
	}
}

/**
 * SetOutputListenerMethod
 *
 * Type alias for EventsManager.setOutputListener.
 *
 * Allows hooks to register passive output listeners only.
 *
 * WARNING:
 * - This impacts global output behavior
 * - Should be used carefully in hooks
 * - Channels are reserved for output listeners and do not apply to flow listeners
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export type SetOutputListenerMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['setOutputListener'];

export type UnsetOutputListenerMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['unsetOutputListener'];

export type ResetOutputListenersMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>['resetOutputListeners'];
