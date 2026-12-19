import type {
	EventsManager,
	ParserManager
} from "@managers";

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
 * Internal dependency context required by ParserHelpers.
 *
 * Provides access to parser diagnostics and information
 * about the current parsing phase and runtime draft.
 *
 * NOTE:
 * - ParserHelpers operates on tokens and resolved declaration indexes.
 * - Parsing lifecycle orchestration remains owned by ParserManager.
 * - ParserHelpers reports parsing issues through warning events.
 *
 * WARNING:
 * - The parser draft is not a finalized runtime snapshot.
 * - Access to the draft is intended for contextual diagnostics.
 * - Parsing must remain deterministic and position-based.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type ParserHelpersContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {

	/** Parsing warning event emission. */
	events: Pick<
		EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		"warn"
	>;

	/** Current parser draft and phase access. */
	parser: Pick<
		ParserManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		"getDraft" | "getPhase"
	>;
};
