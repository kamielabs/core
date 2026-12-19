import {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape,
} from "@types";

import {
	AfterActionHookMethod,
	BeforeActionHookMethod,
	Context,
	GlobalsHookMethod,
	ModulesActionHookMethod,
	ModulesHookMethod,
	StagesBuiltinHookMethod,
	StagesCustomHookMethod,
	StagesDefaultHookMethod
} from "@contexts";

/**
 * DevApi
 *
 * Public-facing developer API exposing controlled hook registration methods.
 *
 * Responsibilities:
 * - Provide a restricted API surface to the developer
 * - Delegate hook registration to underlying managers
 * - Prevent direct access to internal managers and runtime internals
 *
 * Scope:
 * - Stage hooks (builtin + custom)
 * - Stage default overrides
 * - Globals hook
 * - Module hooks
 * - Module action hooks
 *
	 * Architectural role:
	 * - Acts as a bridge between CLI.ts (userland entrypoint) and internal managers
	 * - Ensures only safe and intended extension points are exposed
	 * - Centralizes hook registration behind a single developer-facing API
 *
 * Design principles:
 * - No business logic
 * - No state mutation beyond delegation
 * - Thin wrapper over Context managers
 * - Stable public API surface for developers
 *
	 * Usage:
	 * - Exposed via CLI interface
	 * - Used by developers to register hooks after CLI initialization and before CLI running
	 * - Not intended to expose managers, runtime state or low-level internals directly
 *
 * Notes:
 * - Method names are part of public API → should remain stable
 * - Future extension point: plugin system (onPlugin)
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export class DevApi<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape

> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	/**
	 * Constructor.
	 *
	 * @param ctx - Global execution context
	 */
	private constructor(ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>) {
		this._ctx = ctx;
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): DevApi<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new DevApi<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>(ctx);
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	// -----------------------------------------------------
	// STAGE API
	// -----------------------------------------------------

	/**
	 * Override builtin default stage values.
	 *
	 * Delegates to StagesManager.overrideDefaultStage.
	 *
	 * @param defaults - Default stage overrides
	 */
	public setBuiltinStageDefaults: StagesDefaultHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (defaults) => {
		return this._ctx.stages.overrideDefaultStage(defaults);
	};

	/**
	 * Register a hook for a builtin stage.
	 *
	 * Delegates to StagesManager.registerBuiltinStageHook.
	 *
	 * @param stage - Builtin stage key
	 * @param hook - Hook function
	 */
	public onBuiltinStage: StagesBuiltinHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (stage, hook) => {
		return this._ctx.stages.registerBuiltinStageHook(stage, hook);
	}

	/**
	 * Register a hook for a custom stage.
	 *
	 * Delegates to StagesManager.registerCustomStageHook.
	 *
	 * @param stage - Custom stage key
	 * @param hook - Hook function
	 */
	public onCustomStage: StagesCustomHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (stage, hook) => {
		return this._ctx.stages.registerCustomStageHook(stage, hook);
	}

	// -----------------------------------------------------
	// GLOBALS API
	// -----------------------------------------------------

	/**
	 * Register a global hook.
	 *
	 * Delegates to GlobalsManager.customHook.
	 *
	 * @param hook - Globals hook
	 */
	public onGlobals: GlobalsHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (hook) => {
		return this._ctx.globals.customHook(hook);
	}

	// -----------------------------------------------------
	// MODULE API
	// -----------------------------------------------------

	/**
	 * Register a module hook.
	 *
	 * Delegates to ModulesManager.registerCustomModuleHook.
	 *
	 * @param module - Module key
	 * @param hook - Module hook
	 */
	public onModule: ModulesHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (module, hook) => {
		return this._ctx.modules.registerCustomModuleHook(module, hook);
	};


	public onBeforeAction: BeforeActionHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (hook) => {
		return this._ctx.modules.registerBeforeActionHook(hook)
	};


	public onAfterAction: AfterActionHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (hook) => {
		return this._ctx.modules.registerAfterActionHook(hook)
	};
	/**
	 * Register an action hook for a module.
	 *
	 * Delegates to ModulesManager.registerCustomActionHook.
	 *
	 * @param module - Module key
	 * @param action - Action key
	 * @param hook - Action hook
	 */
	public onModuleAction: ModulesActionHookMethod<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> = (module, action, hook) => {
		return this._ctx.modules.registerCustomActionHook(module, action, hook);
	};

	// -----------------------------------------------------
	// FUTURE
	// -----------------------------------------------------


	/**
	 * Future extension point for plugin system.
	 *
	 * Example:
	 * - onPlugin()
	 */
}
