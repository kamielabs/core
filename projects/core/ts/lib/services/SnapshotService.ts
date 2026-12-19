import type {
	Context,
	SnapshotFullContext
} from "@contexts";

import type {
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape,
	DeepReadonly
} from "@types";

/**
 * Immutable exposure service for Core declarations
 * and effective configuration.
 *
 * Responsibilities:
 * - Aggregate Core metadata, settings and declaration dictionaries.
 * - Construct a fully detached snapshot of these data structures.
 * - Enforce deep runtime immutability before publication.
 *
 * NOTE:
 * - Snapshots contain declaration data, not runtime facts.
 * - Snapshots are available after Core initialization.
 * - Each invocation constructs an independent snapshot.
 *
 * WARNING:
 * - Never expose mutable references to Core internals.
 * - Always clone the complete snapshot before freezing it.
 * - Do not freeze manager-owned data through shared references.
 * - Do not introduce runtime resolution or business logic here.
 */
export class SnapshotService {

	private constructor() { }

	public static create(): SnapshotService {
		return new SnapshotService();
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	/**
	 * Constructs an independent immutable snapshot
	 * of Core declarations and effective configuration.
	 *
	 * Construction steps:
	 * - Aggregate the current declaration dictionaries.
	 * - Deeply clone the complete data structure.
	 * - Deeply freeze the detached copy.
	 *
	 * WARNING:
	 * - The aggregated source object must never be returned directly.
	 */
	public snapshotContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): SnapshotFullContext<TEvents, TChannels, TStages, TGlobals, TModules> {

		const snap = {
			meta: ctx.meta.getMeta(),
			settings: ctx.settings,
			events: ctx.events.getDict(),
			channels: ctx.channels.get(),
			stages: ctx.stages.getDict(),

			// TODO: Populate the internationalization snapshot dictionary.
			// Today: reserved field, stays empty in this release (see SnapshotFullContext.i18n).
			i18n: {},

			globals: ctx.globals.getDict(),
			modules: ctx.modules.getDict(),
		};

		const frozen = ctx.helpers.core.deepFreeze(
			ctx.helpers.core.deepClone(snap)
		);

		return frozen as typeof frozen & DeepReadonly<typeof frozen>;
	}
}
