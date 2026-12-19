import type { FinalChannels } from "@data";

import type {
	CoreMetaShape,
	CLISettings,
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreEventsShapeDecl,
	CoreStagesShapeDecl,
	CoreGlobalsShapeDecl,
	CoreModulesShapeDecl,
	CoreTextsShape,
	DeepReadonly
} from "@types";

/**
 * Complete immutable snapshot of Core declarations
 * and effective configuration.
 *
 * Provides inspection capabilities without exposing
 * internal managers or mutable runtime state.
 *
 * NOTE:
 * - Contains declaration dictionaries and their indexes.
 * - Contains effective CLI settings and metadata.
 * - Available throughout developer hook execution.
 *
 * WARNING:
 * - All snapshot data must be deeply read-only.
 * - No mutable references to Core internals may be exposed.
 * - SnapshotService must enforce deep cloning and freezing.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 */
export type SnapshotFullContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape
> = DeepReadonly<{

	/** Core and CLI metadata. */
	meta: CoreMetaShape;

	/** Effective CLI configuration. */
	settings: CLISettings;

	/** Final merged event declarations and indexes. */
	events: CoreEventsShapeDecl<TEvents>;

	/** Final merged channel declarations. */
	channels: FinalChannels<TChannels>;

	/** Final merged stage declarations and indexes. */
	stages: CoreStagesShapeDecl<TStages>;

	/**
	 * Internationalization declaration dictionary.
	 *
	 * TODO: Implement snapshot population in a future release.
	 *
	 * NOTE:
	 * - Currently exposed as an empty dictionary.
	 * - Nothing populates it in this release: the field only
	 *   reserves its place in the public snapshot shape.
	 * - Hooks that need translations use tools.i18n.text and
	 *   tools.i18n.description, available from globals hooks.
	 */
	i18n: CoreTextsShape;

	/** Final merged global declarations and indexes. */
	globals: CoreGlobalsShapeDecl<TGlobals>;

	/** Final merged module declarations and indexes. */
	modules: CoreModulesShapeDecl<TModules>;

}>;
