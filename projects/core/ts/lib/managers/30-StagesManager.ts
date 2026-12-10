import {
	Context,
	StageHook
} from "@contexts";

import { BUILTIN_STAGES, FinalStages } from "@data";

import {
	BuiltinStageKey,
	BuiltinStageOptions,
	CoreChannelsShape,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreStagesShapeDecl,
	CoreTextsShape,
	CustomStageKey,
	CustomStageOptions,
	DefaultStageOptions,
	OptionDefault,
	ParsedOptionValue,
	RuntimeAppShape,
	RuntimeStageDraft,
	RuntimeStageFacts,
	StageOption,
	StageShape
} from "@types";

/**
 * WARNING: Prevent stage name collision with reserved names ("default" + defaultStageName) → enforced at init/build time
 *
 * FIX: Add validation helper for paths (exists, permissions, normalization) → Replace direct `fs.existsSync`
 *
 * FIX: Replace direct `fs` usage with CoreHelpers (cross-platform FS abstraction) → Required for Windows / multi-shell compatibility
 *
 * FIX: Normalize path handling (support "~", relative paths, env expansion) → Should be centralized in CoreHelpers
 *
 * TODO: Replace Object.hasOwn(...) for builtin detection (type-safe or data-driven) → Avoid coupling logic to hook registration state
 *
 * TODO: Ensure _coreStageHook is platform-safe (depends on FS helpers)
 *
 * TODO: Consider splitting resolve() if complexity grows
 *
 * TODO: Add debug trace for option resolution (DX improvement)
 *
 * NOTE: Make default stage name configurable (not hardcoded "default")
 */

/**
 * StagesManager
 *
 * Central resolver responsible for computing runtime stage facts.
 *
 * Responsibilities:
 * - Resolve active stage name from environment.
 * - Apply builtin declaration overrides.
 * - Resolve stage options from defaults, environment files and variables.
 * - Execute core invariant validation.
 * - Execute the optional developer hook.
 * - Produce immutable RuntimeStageFacts.
 *
 * Runtime role:
 * - Stages define pre-runtime configuration.
 * - They provide baseline settings consumed by subsequent runtime phases.
 *
 * Design principles:
 * - Mutable draft during resolution and hook execution.
 * - Immutable stage facts after finalization.
 * - No mutation of finalized stage facts.
 */
export class StagesManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	private _dict: CoreStagesShapeDecl<TStages>;
	private _draft?: RuntimeStageDraft | undefined;
	private _resolved?: RuntimeStageFacts;

	/**
	 * Stored overrides for builtin default stage declarations.
	 *
	 * Applied to a cloned stage declaration before environment
	 * loading and option resolution.
	 */
	private _builtinStageDefaults?: {
		file?: string;
		localesDir?: string;
		options?: Partial<DefaultStageOptions>;
	};

	/**
	 * Builtin stage hooks registry.
	 *
	 * Keys are inferred from BuiltinStageKey<TStages>.
	 * Each hook is strongly typed against the final stage options,
	 * including custom extensions.
	 */
	private _builtinStageHooks: {
		[S in BuiltinStageKey<TStages>]?: StageHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			BuiltinStageOptions<TStages, S>
		>
	} = {};

	/**
	 * Custom stage hooks registry.
	 *
	 * Keys are inferred from custom stage declarations,
	 * excluding builtin stage names.
	 */
	private _customStageHooks: {
		[S in CustomStageKey<TStages>]?: StageHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			CustomStageOptions<TStages, S>
		>
	} = {};

	/**
	 * Initialize the stage registry.
	 *
	 * The environment lookup index is populated during init().
	 */
	private constructor(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		stages: FinalStages<TStages>
	) {
		this._ctx = ctx;
		this._dict = {
			stages,
			envIndex: { byStage: {} }
		};
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		stages: FinalStages<TStages>
	): StagesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new StagesManager(ctx, stages);
	}

	public init: () => Promise<void> = async (): Promise<void> => {
		this._resolveIndexes();
		this._freezeDict();
	}

	/**
	 * Freeze the declaration dictionary once the environment
	 * lookup index is prepared.
	 */
	private _freezeDict() {
		this._dict = this._ctx.helpers.core.deepFreeze(this._dict);
	}

	/**
	 * Store the mutable runtime stage draft before final freezing.
	 */
	private _setDraft(state: RuntimeStageDraft) {
		this._draft = state;
	}

	/**
	 * Clear the mutable runtime stage draft once resolution is finalized.
	 */
	private _clearDraft() {
		this._draft = undefined;
	}

	/**
	 * Freeze and persist the final immutable runtime stage facts.
	 */
	private _setResolved(state: RuntimeStageDraft): void | never {
		if (this._resolved) {
			this._ctx.events.throw('stagesAlreadyResolved');
		}

		this._resolved = this._ctx.helpers.core.deepClone(state);
		this._resolved = this._ctx.helpers.core.deepFreeze(this._resolved);
	}

	public getDict(): CoreStagesShapeDecl<TStages> {
		return this._dict;
	}

	/**
	 * Return the current mutable runtime stage draft.
	 */
	public getDraft(): RuntimeStageDraft {
		if (!this._draft) {
			this._ctx.events.throw('stagesMissingDraft');
		}
		return this._draft;
	}

	/**
	 * Return the final immutable runtime stage facts.
	 */
	public getResolved(): RuntimeStageFacts {
		if (!this._resolved) {
			this._ctx.events.throw('stagesMissingResolved');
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
	 * Build the environment variable lookup index for declared stages.
	 *
	 * Validates the uniqueness of environment variable bindings
	 * within each stage.
	 */
	private _resolveIndexes() {
		const stages = this._dict.stages;

		for (const stageName in stages) {
			const stage = stages[stageName];
			if (!stage) continue;

			for (const [optionName, opt] of Object.entries(stage.options)) {
				if (!opt) continue;

				const envKey = opt.env;
				if (!envKey) continue;

				if (this._dict.envIndex.byStage[stageName]?.byEnv[envKey]) {
					const existing = this._dict.envIndex.byStage[stageName].byEnv[envKey];

					this._ctx.events.throw('stageDuplicateEnv', {
						details: [
							`Env Key: ${envKey}`,
							`Stage: ${existing.stageName}`,
							`Option: ${existing.optionName}`
						]
					});
				}

				this._dict.envIndex.byStage[stageName] ??= { byEnv: {} };

				this._dict.envIndex.byStage[stageName].byEnv[envKey] = {
					env: envKey,
					stageName,
					optionName
				};
			}
		}
	}

	/**
	 * Resolve a single option value.
	 *
	 * Resolution priority:
	 * DEFAULT < ENV_FILE < ENV_VAR
	 *
	 * Stage options are pre-runtime only: their resolved values become the
	 * baseline consumed later by the runtime services and managers.
	 *
	 * A stage file value that cannot be cast to the type of the option
	 * default is persisted state: it is reported with
	 * `stageOptionInvalidFileType` (warning) and ignored, so the
	 * application can still run a repair command. An invalid environment
	 * value comes from the current invocation and stops resolution with
	 * `stageOptionInvalidType`.
	 *
	 * @param optionName - Stage option name, used in error reports
	 * @param opt - Stage option definition
	 * @param envVars - process.env
	 * @param fileEnv - parsed .env file
	 * @param file - stage file path, used in error reports
	 * @returns Parsed option value
	 */
	private async _resolveOptionValue(
		optionName: string,
		opt: StageOption,
		envVars: Record<string, string | undefined>,
		fileEnv: Record<string, string>,
		file: string
	): Promise<OptionDefault> {
		const envKey = opt.env;
		const defaultValue = opt.default;

		let value = defaultValue;

		const fileRaw = envKey ? fileEnv[envKey] : undefined;

		if (fileRaw !== undefined) {
			const cast = this._ctx.helpers.core.castEnvValue(fileRaw, defaultValue);

			if (cast.ok) {
				value = cast.value;
			} else {
				await this._ctx.events.warn('stageOptionInvalidFileType', {
					details: [`option: ${optionName}`, `value: "${fileRaw}"`, `expected: ${cast.expected}`, `source: stage file ${file}`]
				});
			}
		}

		const envRaw = envKey ? envVars[envKey] : undefined;

		if (envRaw !== undefined) {
			const cast = this._ctx.helpers.core.castEnvValue(envRaw, defaultValue);

			if (!cast.ok) {
				return this._ctx.events.throw('stageOptionInvalidType', {
					details: [`option: ${optionName}`, `value: "${envRaw}"`, `expected: ${cast.expected}`, `source: env ${envKey}`]
				});
			}

			value = cast.value;
		}

		return value;
	}

	/**
	 * Apply developer overrides to a cloned builtin stage declaration
	 * before resolving its environment and option values.
	 */
	private _applyBuiltinStageDefaults(
		stageName: string,
		stage: StageShape,
	): void {
		const values = this._builtinStageDefaults;

		if (!values || stageName !== "default") {
			return;
		}

		if (values.file !== undefined) {
			stage.file = values.file;
		}

		if (values.localesDir !== undefined) {
			stage.localesDir = values.localesDir;
		}

		if (values.options) {
			for (const key of Object.keys(values.options) as Array<keyof typeof values.options>) {
				const value = values.options[key];

				if (value === undefined) {
					continue;
				}

				const option = stage.options[key];

				if (!option) {
					continue;
				}

				option.default = value;
			}
		}
	}

	/**
	 * Override builtin default stage configuration before resolution.
	 *
	 * Supports selective overrides of builtin option defaults,
	 * the environment file and the locales directory.
	 */
	public overrideDefaultStage(values: {
		file?: string;
		localesDir?: string;
		options?: Partial<DefaultStageOptions>
	}) {
		this._builtinStageDefaults = values;
	}

	/**
	 * Register a hook for a builtin stage.
	 *
	 * @param stage - Builtin stage key
	 * @param hook - Hook function
	 */
	public registerBuiltinStageHook<
		S extends BuiltinStageKey<TStages>
	>(
		stage: S,
		hook: StageHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			BuiltinStageOptions<TStages, S>
		>
	) {
		this._builtinStageHooks[stage] = hook;
	}

	/**
	 * Register a hook for a custom stage.
	 *
	 * @param stage - Custom stage key
	 * @param hook - Hook function
	 */
	public registerCustomStageHook<
		S extends CustomStageKey<TStages>
	>(
		stage: S,
		hook: StageHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			CustomStageOptions<TStages, S>
		>
	) {
		this._customStageHooks[stage] = hook;
	}

	/**
	 * Retrieve the hook associated with a stage.
	 *
	 * Resolution order:
	 * - builtin hooks
	 * - custom hooks
	 *
	 * @param stage - Stage name
	 * @returns Hook or undefined
	 */
	public getStageHook(
		stage: string
	): StageHook<
		TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp
	> | undefined {
		const builtin = this._builtinStageHooks as Record<string, any>;
		const custom = this._customStageHooks as Record<string, any>;

		return builtin[stage] ?? custom[stage];
	}

	/**
	 * Core invariant hook (always executed).
	 *
	 * Validates the type of the language option when present.
	 *
	 * Emits internal events on failure.
	 *
	 * @param options - Resolved stage options
	 */
	private async _coreStageHook(
		options: Record<string, ParsedOptionValue>
	) {
		const lang = options.lang;
		// const workingDir = options.workingDir;

		if (lang !== undefined && typeof lang !== 'string') {
			this._ctx.events.throw('stageMissingLang', {
				details: [`Lang: ${lang}`]
			});
		}

		// if (workingDir) {
		// 	if (typeof workingDir !== 'string' || !fs.existsSync(workingDir)) {
		// 		this._ctx.events.throw('stageMissingWorkingDir', { details: [`Path: ${workingDir}`] });
		// 	}
		// }
	}

	/**
	 * Resolve the active stage.
	 *
	 * Steps:
	 * 1. Determine the active stage name.
	 * 2. Clone its declaration.
	 * 3. Apply builtin declaration overrides.
	 * 4. Load the environment file and resolve option values.
	 * 5. Create the mutable runtime draft.
	 * 6. Emit the stage hooking event.
	 * 7. Execute core invariant validation.
	 * 8. Execute the optional developer hook.
	 * 9. Freeze the final runtime facts and clear the draft.
	 *
	 * Subsequent runtime phases consume the finalized stage facts.
	 */
	public async resolve(): Promise<void> {

		const rawStage = process.env._NODE_CLI_STAGE;
		const defaultStageName = this._ctx.settings.defaultStageName ?? 'default';

		const stageName =
			!rawStage || rawStage === defaultStageName
				? 'default'
				: rawStage;

		if (!Object.hasOwn(this._dict.stages, stageName)) {
			this._ctx.events.throw('stageMissing', {
				details: [`Name: ${stageName}`]
			});
		}

		const stage = this._ctx.helpers.core.deepClone(
			this._dict.stages[stageName]
		);

		if (!stage) {
			this._ctx.events.throw('stageMissing', {
				details: [`Name: ${stageName}`]
			});
		}

		// Apply defaults only for builtin stage
		if (Object.hasOwn(BUILTIN_STAGES, stageName)) {
			this._applyBuiltinStageDefaults(stageName, stage);
		}

		if (typeof stage.file !== 'string') {
			this._ctx.events.throw('stageMissingFile', {
				details: [`StageFile: ${stage.file}`]
			});
		}

		const envVars = process.env as Record<string, string | undefined>;

		const fileEnv = this._ctx.helpers.core.loadEnvFile(stage.file);

		const resolvedOptions: Record<string, ParsedOptionValue> = {};

		for (const optionName in stage.options) {
			const opt = stage.options[optionName];
			if (!opt) continue;

			resolvedOptions[optionName] = await this._resolveOptionValue(
				optionName,
				opt,
				envVars,
				fileEnv,
				stage.file
			);
		}

		const facts: RuntimeStageDraft = {
			name: stageName,
			file: stage.file,
			...(stage.localesDir !== undefined
				? { localesDir: stage.localesDir }
				: {}),
			options: resolvedOptions
		};

		this._setDraft(facts);

		await this._ctx.events.emit('stageHooking');

		await this._coreStageHook(this.getDraft().options);

		const hook = this.getStageHook(stageName);

		if (hook) {
			await hook({
				options: this.getDraft().options,
				tools: this._ctx.services.tools.stageContext(this._ctx),
				runtime: this._ctx.services.runtime.stageContext(this._ctx),
				snapshot: this._ctx.services.snapshot.snapshotContext(this._ctx)
			});
		}

		this._setResolved(this.getDraft());
		this._clearDraft();
	}
}
