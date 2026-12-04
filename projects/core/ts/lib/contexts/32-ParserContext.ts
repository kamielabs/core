import { EventsManager, ParserManager } from "@managers";
import { CoreChannelsShape, CoreEventsShape, CoreGlobalsShape, CoreModulesShape, CoreStagesShape, CoreTextsShape, RuntimeAppShape } from "@types";

export type ParserHelpersContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	events: Pick<
		EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		"emit" | "warn" | "throw"
	>;

	parser: Pick<
		ParserManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		"getDraft" | "getPhase"
	>;
};
