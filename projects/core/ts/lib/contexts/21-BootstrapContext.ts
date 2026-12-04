import { CoreHelpers } from "@helpers"
import { EventsManager } from "@managers"
import {
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types"

export type BootstrapManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	events: {
		throw: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["throw"]
	}
	helpers: {
		core: CoreHelpers
	}
}
