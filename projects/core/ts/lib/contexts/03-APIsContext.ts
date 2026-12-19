import type {
	DevApi,
	CoreConsoleService
} from "@api";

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
 * Internal Core API components container.
 *
 * Groups the developer hook registration interface
 * and the builtin console presentation component.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type CoreAPIsContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {

	/** Developer-facing hook registration API. */
	devapi: DevApi<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/** Builtin console output presentation component. */
	console: CoreConsoleService<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
};
