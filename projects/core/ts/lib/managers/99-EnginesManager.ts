// NOTE:
// - EnginesManager is a selector, not an execution engine itself
// - It resolves and instantiates the correct engine implementation
// - Actual execution logic is delegated to the selected Engine

// WARNING:
// - Engine selection is based on CLI settings
// - Unknown engines result in a fatal error
// - Runner is resolved from ModulesManager and injected into the engine

// TODO: after v0.2.0 — Make engines fully generic with global core shape

import {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";
import { Context } from "@contexts";
import { BUILTIN_ENGINES } from "@data";
import { StandardEngine, FedEngine } from "@engines";

/**
 * EnginesManager
 *
 * Engine selector responsible for:
 * - Resolving the engine implementation from settings
 * - Instantiating the selected engine
 * - Delegating execution to it
 *
 * Responsibilities:
 * - Select one builtin engine from `BUILTIN_ENGINES`
 * - Inject context and the final action runner into the engine
 * - Delegate run() execution
 *
 * Supported engine families:
 * - `StandardEngine` → procedural phase execution
 * - `FedEngine` → flow-listener registration and event-driven execution
 *
 * Non-responsibilities:
 * - No lifecycle orchestration
 * - No runtime state management
 * - No execution logic
 * - No custom engine registry yet
 *
 * These are handled by the selected Engine implementation.
 *
 * Architectural note:
 * - This class is currently a selector/factory
 * - Engine instances currently receive the full context, even though the
 *   long-term target is a tighter surface exposing only phase setters and runner
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export class EnginesManager<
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
	 * Selected engine instance.
	 */
	private engine!: StandardEngine<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
		| FedEngine<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Execution runner resolved from ModulesManager.
	 *
	 * This is the final action runner consumed by the selected engine once all
	 * runtime phases have been completed.
	 */
	private runner!: () => Promise<void> | void;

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
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
	): EnginesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new EnginesManager(ctx);
	}

	/**
	 * Resolve the selected builtin engine and inject its execution dependencies.
	 *
	 * Current inputs:
	 * - runtime settings engine selector
	 * - `ModulesManager.runner()`
	 *
	 * Current limitation:
	 * - only builtin standard/FED engines are supported
	 */
	public init: () => Promise<void> = async (): Promise<void> => {
		/**
		 * Resolve runner from modules manager.
		 */
		this.runner = this._ctx.modules.runner;
		if (!this.runner) {
			this._ctx.events.throw('engineUnknownRunner');
		}

		/**
		 * Resolve engine name from settings (default: "std").
		 */
		const engineName = this._ctx.settings.engine ?? 'std';

		/**
		 * Resolve engine class from built-ins.
		 */
		const classEngine = BUILTIN_ENGINES[engineName];

		if (!classEngine) {
			this._ctx.events.throw('engineUnknown');
		}

		/**
		 * Instantiate selected engine.
		 */
		this.engine = new classEngine(this._ctx, this.runner);

	}

	/**
	 * Delegate execution to the selected engine instance.
	 */
	async run() {
		return await this.engine.run();
	}
}
