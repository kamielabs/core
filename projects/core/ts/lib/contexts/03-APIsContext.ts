import { ApiService, CoreConsoleService } from "@api"
import {
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types"

export type CoreAPIsContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	devapi: ApiService<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
	console: CoreConsoleService<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
}
