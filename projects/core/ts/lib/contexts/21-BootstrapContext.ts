import type { CoreHelpers } from "@helpers";
import type { EventsManager } from "@managers";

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
 * Internal dependency context required by BootstrapManager.
 *
 * Provides terminal event handling and shared Core
 * utilities for bootstrap runtime facts resolution.
 *
 * NOTE:
 * - Bootstrap is the first runtime resolution phase.
 * - Resolved bootstrap facts are shared by downstream
 *   runtime resolution phases.
 *
 * WARNING:
 * - Internationalization is not resolved at this phase.
 * - Bootstrap error handling must remain independent
 *   from resolved translation catalogs.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type BootstrapManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	events: {

		/** Throws builtin terminal events. */
		throw: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["throw"];
	};

	helpers: {

		/** Bootstrap runtime facts cloning and freezing utilities. */
		core: CoreHelpers;
	};
};
