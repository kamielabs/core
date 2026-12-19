import {
	Context,
	RuntimeFullContext,
	RuntimeGlobalsContext,
	RuntimeModuleContext,
	RuntimeStageContext
} from "@contexts";

import {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape,
} from "@types";

/**
 * RuntimeService
 *
 * Exposes contextual runtime views for developer hooks.
 *
 * Each runtime view contains:
 * - immutable facts from finalized resolution phases;
 * - the mutable draft of the active resolution phase, if any;
 * - application-owned mutable runtime state.
 *
 * Runtime view containers are shallow-frozen to prevent
 * replacement of their references.
 *
 * Finalized Core facts are independently deep-frozen
 * by their respective managers.
 *
 * Application-owned state is never frozen by this service.
 */
export class RuntimeService {

	private constructor() { };

	public static create(): RuntimeService {
		return new RuntimeService();
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	/**
	 * Stage-level runtime context.
	 *
	 * Bootstrap: immutable facts.
	 * Stage: mutable draft.
	 * App: mutable application state.
	 */
	public stageContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): RuntimeStageContext<TApp> {
		return Object.freeze({
			bootstrap: ctx.bootstrap.getResolved(),
			stage: ctx.stages.getDraft(),
			app: ctx.runtime.getApp()
		});
	}

	/**
	 * Globals-level runtime context.
	 *
	 * Bootstrap and stage: immutable facts.
	 * Globals: mutable draft.
	 * App: mutable application state.
	 */
	public globalsContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): RuntimeGlobalsContext<TApp> {
		return Object.freeze({
			bootstrap: ctx.bootstrap.getResolved(),
			stage: ctx.stages.getResolved(),
			globals: ctx.globals.getDraft(),
			app: ctx.runtime.getApp()
		});
	}

	/**
	 * Module-level runtime context.
	 *
	 * Bootstrap, stage and globals: immutable facts.
	 * Module: mutable draft.
	 * App: mutable application state.
	 */
	public moduleContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): RuntimeModuleContext<TApp> {
		return Object.freeze({
			bootstrap: ctx.bootstrap.getResolved(),
			stage: ctx.stages.getResolved(),
			globals: ctx.globals.getResolved(),
			module: ctx.modules.getDraft(),
			app: ctx.runtime.getApp()
		});
	}

	/**
	 * Complete action-level runtime context.
	 *
	 * All Core runtime facts are finalized and immutable.
	 * App remains the mutable application namespace.
	 */
	public actionContext<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): RuntimeFullContext<TApp> {
		return Object.freeze({
			...ctx.runtime.getResolved(),
			app: ctx.runtime.getApp()
		});
	}
}
