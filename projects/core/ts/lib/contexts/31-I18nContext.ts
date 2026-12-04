import { CoreHelpers, I18nHelpers } from "@helpers";
import { EventsManager, I18nManager, StagesManager } from "@managers";
import { CLISettings, CoreChannelsShape, CoreEventsShape, CoreGlobalsShape, CoreModulesShape, CoreStagesShape, CoreTextsShape, RuntimeAppShape } from "@types";

export type I18nManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TText extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	settings: CLISettings;
	events: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TText, TApp>
	helpers: {
		core: CoreHelpers,
		i18n: I18nHelpers
	},
	stages: {
		getResolved: StagesManager<TEvents, TChannels, TStages, TGlobals, TModules, TText, TApp>["getResolved"]
	}
}

export type I18nTrMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TText extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TText, TApp>["tr"];
