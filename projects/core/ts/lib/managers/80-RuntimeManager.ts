import {
	Context,
} from "@contexts";
import {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape,
	RuntimeFullDraft,
	RuntimeFullFacts,
	RuntimeState,
	RuntimeStateLabel,
	RuntimeStateToLabel,
	RuntimeStateTransitions,
} from "@types";

/**
 * RuntimeManager
 *
 * Central orchestrator of the core execution lifecycle.
 *
 * Responsibilities:
 * - Control and enforce runtime state transitions
 * - Orchestrate resolution order of all managers
 * - Build the global runtime facts progressively (draft → resolved)
 * - Emit lifecycle events at each step
 *
 * Core role:
 * - Single source of truth for runtime progression
 * - Guarantees deterministic execution flow
 * - Prevents invalid lifecycle transitions
 *
 * Lifecycle phases (ordered):
 * - init → bootstrap → stage → i18n → globals → module → ready
 *
 * Each phase:
 * - Resolves a specific manager
 * - Updates runtime draft
 * - Emits lifecycle events
 * - Advances internal state machine
 *
	 * State machine:
	 * - Enforced via _runtimeState and _runtimeTransitions
	 * - Any invalid transition emits a terminal runtime event
	 * - Ensures strict execution order
 *
 * Draft model:
 * - _draft is progressively filled during lifecycle
 * - Each phase injects its resolved facts
 * - Final runtime is frozen at "ready"
 *
 * Context exposure:
 * - Hook runtime views (stage, globals, module, action) are built by
 *   RuntimeService (services/RuntimeService.ts), not by this manager
 *
 * Design principles:
 * - Deterministic lifecycle orchestration
 * - Strict state enforcement
 * - Progressive runtime construction
 * - No mutation after ready state
 *
 * Notes:
 * - This manager does NOT contain business logic
 * - It only orchestrates managers and enforces invariants
 * - All side effects are delegated to managers and events
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export class RuntimeManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {
	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	private _draft?: RuntimeFullDraft | undefined;
	private _resolved?: RuntimeFullFacts;

	private _app: TApp;
	/**
	 * Current runtime state.
	 */
	private _runtimeState: RuntimeState;

	/**
	 * Allowed state transitions.
	 *
	 * Key = current state
	 * Value = allowed next states
	 */
	private readonly _runtimeTransitions: RuntimeStateTransitions = {
		[RuntimeState.init]: [RuntimeState.bootstrap],
		[RuntimeState.bootstrap]: [RuntimeState.stage],
		[RuntimeState.stage]: [RuntimeState.i18n],
		[RuntimeState.i18n]: [RuntimeState.globals],
		[RuntimeState.globals]: [RuntimeState.module],
		[RuntimeState.module]: [RuntimeState.ready],
		[RuntimeState.ready]: []
	};
	/**
	 * Constructor.
	 *
	 * Initializes runtime in "init" state.
	 *
	 * @param ctx - Global execution context
	 */
	private constructor(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		app: TApp
	) {
		this._ctx = ctx;
		this._app = app;
		this._draft = {} satisfies RuntimeFullDraft;
		this._runtimeState = RuntimeState.init;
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
		app: TApp
	): RuntimeManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new RuntimeManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>(ctx, app);
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	/**
	 * Get current runtime state label.
	 *
	 * @returns string
	 */
	public getState(): keyof typeof RuntimeStateLabel {
		return RuntimeStateToLabel[this._runtimeState];
	}

	/**
	 * Check if runtime is in a specific state.
	 *
	 * @param state - State label
	 * @returns boolean
	 */
	public isState(
		state: keyof typeof RuntimeStateLabel
	): boolean {
		return this._runtimeState === RuntimeStateLabel[state];
	}

	/**
	 * Transition runtime to next state.
	 *
	 * Validates transition against allowed transitions map.
	 *
	 * @param next - Next state enum
	 */
	private _setState(next: RuntimeState) {
		const currentLabel = RuntimeStateToLabel[this._runtimeState];
		const nextLabel = RuntimeStateToLabel[next];

		if (!this._runtimeTransitions[this._runtimeState].includes(next)) {
			this._ctx.events.throw('runtimeInvalidTransition', {
				details: [
					`current: ${currentLabel}`,
					`next: ${nextLabel}`
				]
			})
		}
		this._runtimeState = next;
	}

	/**
	 * Drop the mutable runtime draft once the final runtime has been frozen.
	 */
	private _clearDraft() {
		this._draft = undefined;
	}

	/**
	 * Validate and assemble complete Core runtime facts.
	 *
	 * Every runtime component must be available before
	 * the Core runtime can enter its ready state.
	 */
	private _completeDraft(): RuntimeFullFacts {
		const {
			bootstrap,
			stage,
			i18n,
			globals,
			module,
			parser
		} = this.getDraft();

		if (
			bootstrap === undefined ||
			stage === undefined ||
			i18n === undefined ||
			globals === undefined ||
			module === undefined ||
			parser === undefined
		) {
			this._ctx.events.throw('runtimeMissingResolved', {
				details: [
					"Cannot finalize an incomplete Core runtime."
				]
			});
		}

		return {
			bootstrap,
			stage,
			i18n,
			globals,
			module,
			parser
		};
	}

	/**
	 * Freeze and persist the final resolved runtime facts.
	 *
	 * This method is intended to run exactly once, at the end of the lifecycle.
	 */
	private _setResolved(state: RuntimeFullFacts): void | never {
		if (this._resolved) {
			this._ctx.events.throw('runtimeAlreadyResolved');
		}
		this._resolved = this._ctx.helpers.core.deepClone(state);
		this._resolved = this._ctx.helpers.core.deepFreeze(this._resolved);
	}

	/**
 * Return the progressive Core runtime assembly.
 */
	public getDraft(): RuntimeFullDraft {
		if (!this._draft) {
			this._ctx.events.throw('runtimeMissingDraft');
		}

		return this._draft;
	}

	/**
	 * Return the complete immutable Core runtime facts.
	 */
	public getResolved(): RuntimeFullFacts {
		if (!this._resolved) {
			this._ctx.events.throw('runtimeMissingResolved');
		}

		return this._resolved;
	}

	/**
	 * Indicates if state is resolved.
	 */
	public isResolved(): boolean {
		return !!this._resolved;
	}

	/**
	 * Initialize runtime.
	 *
	 * Emits:
	 * - runtimeInit
	 */
	public async setInit() {
		await this._ctx.events.emit('runtimeInit');
	}

	/**
	 * Resolve bootstrap phase.
	 *
	 * Steps:
	 * - Emit bootstrapInit
	 * - Resolve BootstrapManager
	 * - Update runtime draft
	 * - Transition state
	 * - Emit bootstrapReady
	 */
	public async setBootstrap() {
		await this._ctx.events.emit('bootstrapInit');
		await this._ctx.bootstrap.resolve();
		this._setState(RuntimeState.bootstrap);
		this.getDraft().bootstrap = this._ctx.bootstrap.getResolved();
		await this._ctx.events.emit('bootstrapReady');
	}

	/**
	 * Resolve stage phase.
	 *
	 * Steps:
	 * - Emit stageInit
	 * - Resolve StagesManager
	 * - Update runtime draft
	 * - Resolve i18n (dependent on stage)
	 * - Initialize parser
	 * - Emit stageReady
	 */
	public async setStage() {
		await this._ctx.events.emit('stageInit');

		await this._ctx.stages.resolve();

		const stage = this._ctx.stages.getResolved();

		this._setState(RuntimeState.stage);
		this.getDraft().stage = stage;

		await this._setI18n();
		await this._setParser();

		const displayStageName = this._ctx.helpers.core.getDisplayStageName(
			stage.name,
			this._ctx.settings.defaultStageName
		);

		await this._ctx.events.emit("stageReady", {
			values: { stage: `${displayStageName}` }
		});
	}

	/**
	 * Initialize parser resolution for the current runtime cycle.
	 *
	 * This internal step emits `parserInit` and lets `ParserManager`
	 * accumulate parsing state inside its own draft store.
	 */
	private async _setParser() {
		await this._ctx.events.emit('parserInit');
		await this._ctx.parser.resolve();
	}

	/**
	 * Resolve i18n phase.
	 *
	 * Internal step triggered after stage resolution.
	 *
	 * It resolves the active language, freezes runtime i18n facts
	 * and injects them into the runtime draft before the parser is finalized.
	 */
	private async _setI18n() {
		await this._ctx.events.emit('i18nInit');
		await this._ctx.i18n.resolve();
		this._setState(RuntimeState.i18n);
		const i18n = this._ctx.i18n.getResolved();
		this.getDraft().i18n = i18n;
		await this._ctx.events.emit('i18nReady');
	}

	/**
	 * Resolve globals phase.
	 *
	 * Steps:
	 * - Emit globalsInit
	 * - Resolve GlobalsManager
	 * - Update runtime draft
	 * - Transition state
	 * - Emit globalsReady
	 */
	public async setGlobals() {
		await this._ctx.events.emit('globalsInit');
		await this._ctx.globals.resolve();
		this._setState(RuntimeState.globals);
		this.getDraft().globals = this._ctx.globals.getResolved();
		await this._ctx.events.emit('globalsReady', {
			values: {
				globals: JSON.stringify(this.getDraft().globals!, null, 4)
			}
		});
	}

	/**
	 * Resolve module/action phase.
	 *
	 * Steps:
	 * - Emit modulesInit
	 * - Resolve ModulesManager (includes parser.resolveModule)
	 * - Update runtime draft
	 * - Transition state
	 * - Emit modulesReady
	 *
	 * Note:
	 * - Module and action are resolved together
	 */
	public async setModules() {
		await this._ctx.events.emit('modulesInit');
		await this._ctx.modules.resolve();
		this._setState(RuntimeState.module);
		this.getDraft().module = this._ctx.modules.getResolved();
		await this._ctx.events.emit('modulesReady');
	}


	/**
	 * Finalize the complete Core runtime.
	 *
	 * The parser must be finalized and all runtime facts
	 * must be available before entering the ready state.
	 */
	public async setReady() {
		this._ctx.parser.finalize();

		await this._ctx.events.emit('parserReady');

		this.getDraft().parser = this._ctx.parser.getResolved();

		const facts = this._completeDraft();

		this._setState(RuntimeState.ready);

		this._setResolved(facts);
		this._clearDraft();

		await this._ctx.events.emit('runtimeReady');
	}

	public getApp(): TApp {
		return this._app;
	}
}
