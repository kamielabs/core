import { Context, GlobalsHook } from "@contexts";
import { FinalGlobals } from "@data";
import {
	CoreEventsShape,
	CoreStagesShape,
	CoreGlobalsShapeDecl,
	EffectiveGlobalsShape,
	CoreModulesShape,
	RuntimeGlobalsFacts,
	ExtractGlobals,
	RuntimeStageFacts,
	RuntimeAppShape,
	CoreChannelsShape,
	CoreTextsShape,
	RuntimeGlobalsDraft,
	CLIFlag,
	EffectiveGlobalsGroupShape,
	GlobalValueCheck,
	OptionDefault,
	ParsedOptionValue
} from "@types";


/**
 * GlobalsManager
 *
 * Runtime resolver responsible for global CLI options.
 *
 * Responsibilities:
 * - Index global options (ENV + CLI flags)
 * - Validate ENV uniqueness across stages and globals
 * - Parse CLI global flags
 * - Resolve final global values using multi-source precedence
 * - Execute optional developer hook
 * - Produce immutable RuntimeGlobalsFacts
 *
 * Position in lifecycle:
 * - Executes AFTER stages resolution
 * - Executes BEFORE modules/actions resolution
 * - Represents the final step before runtime is considered "ready"
 *
 * Core concept:
 * - Globals act as the bridge between pre-runtime (stages/env)
 *   and runtime execution (modules/actions)
 * - Each option belongs to a parent group key used as the final runtime namespace
 *
 * Resolution model:
 * - Each global option is backed by an ENV variable (single source of truth)
 * - One ENV variable may expose zero to many associated CLI flags
 * - CLI flags (if defined) override ENV values
 * - Final value is always stored in the runtime globals dictionary
 *
 * Precedence order:
 * DEFAULT < ENV_FILE < ENV_VAR < CLI_FLAG
 *
 * CLI behavior:
 * - Flags may accept a value → that value is used directly
 * - Flags may be value-less → a predefined value is injected
 * - Multiple flags may map to the same global option
 * - Builtin globals enable `help` and `version` overrides even in runtimes
 *   that do not expose standard module selection
 *
 * Design principles:
 * - Deterministic resolution (single pass)
 * - ENV variables are the canonical runtime storage
 * - CLI is only an override layer
 * - No mutation after resolution (freeze enforced)
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTexts
 */
export class GlobalsManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	private _dict: CoreGlobalsShapeDecl<TGlobals>;
	private _draft?: RuntimeGlobalsDraft | undefined;
	private _resolved?: RuntimeGlobalsFacts;

	/**
	 * Closed value sets, keyed by "group.option".
	 *
	 * Only options with a closed set are present: options without
	 * CLI flag, or with an input flag lacking `choices`, stay open.
	 */
	private _allowedValues = new Map<string, readonly ParsedOptionValue[]>();

	/**
	 * Optional developer-defined hook executed after globals resolution.
	 *
	 * Provides:
	 * - resolved options
	 * - runtime context
	 * - tools access
	 * - snapshot access
	 */
	private _customGlobalsHook: GlobalsHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> | undefined = undefined;

	/**
	 * Constructor.
	 *
	 * Initializes globals dictionary and builds:
	 * - ENV index
	 * - CLI flag index
	 *
	 * @param ctx - Global execution context
	 * @param GlobalsDict - Final globals declaration
	 */
	private constructor(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		globals: FinalGlobals<TGlobals>
	) {
		this._ctx = ctx;
		this._dict = {
			options: globals,
			flagIndex: { byKey: {} },
			envIndex: { byEnv: {} }
		} satisfies CoreGlobalsShapeDecl<TGlobals>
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
		globals: FinalGlobals<TGlobals>
	): GlobalsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new GlobalsManager(ctx, globals);
	}

	public init: () => Promise<void> = async (): Promise<void> => {
		this._resolveIndexes();
		this._freezeDict();
	};

	/**
	 * Freeze the declaration dictionary once all lookup indexes are prepared.
	 */
	private _freezeDict() {
		this._dict = this._ctx.helpers.core.deepFreeze(this._dict);
	}

	/**
	 * Store the mutable globals draft before finalization.
	 */
	private _setDraft(state: RuntimeGlobalsDraft) {
		this._draft = state;
	}

	/**
	 * Clear the mutable globals draft once resolution is finalized.
	 */
	private _clearDraft() {
		this._draft = undefined;
	}

	/**
	 * Freeze and persist the final immutable runtime globals facts.
	 */
	private _setResolved(state: RuntimeGlobalsDraft): void | never {
		if (this._resolved) {
			this._ctx.events.throw('globalsAlreadyResolved');
		}

		this._resolved = this._ctx.helpers.core.deepClone(state);
		this._resolved = this._ctx.helpers.core.deepFreeze(this._resolved);
	}

	public getDict(): Readonly<CoreGlobalsShapeDecl<TGlobals>> {
		const dict = this._ctx.helpers.core.deepClone(this._dict);
		this._ctx.helpers.core.deepFreeze(dict)
		return dict;
	}

	/**
	 * Return the current mutable globals draft.
	 */
	public getDraft(): RuntimeGlobalsDraft {
		if (!this._draft) {
			this._ctx.events.throw('globalsMissingDraft');
		}

		return this._draft;
	}

	/**
	 * Return the final immutable runtime globals facts.
	 */
	public getResolved(): RuntimeGlobalsFacts {
		if (!this._resolved) {
			this._ctx.events.throw('globalsMissingResolved');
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
	 * Resolve lifecycle.
	 *
	 * Steps:
	 * 1. Validate ENV collisions with stage definitions
	 * 2. Load ENV sources (bootstrap + stage file)
	 * 3. Determine parser next phase (args or module)
	 * 4. Parse CLI global flags
	 * 5. Resolve final global values
	 * 6. Emit globalsHooking event
	 * 7. Execute custom hook (if defined)
	 * 8. Freeze and finalize runtime globals
	 *
	 * The parser phase selected here depends on module capabilities:
	 * `__defaultModule__` runtimes continue directly to `args`, while standard
	 * runtimes continue to `module`.
	 *
	 * @returns Promise<void>
	 */
	public async resolve(): Promise<void> {

		const bootstrap = this._ctx.bootstrap.getResolved();

		const stage = this._ctx.stages.getResolved();

		this._validateGlobalsVsStageEnv(stage);

		const fileEnv = this._ctx.helpers.core.loadEnvFile(stage.file);

		const envVars = bootstrap.envs;


		// Parse CLI globals
		await this._ctx.parser.resolveGlobals(this._dict.flagIndex);

		const resolved = await this._resolveGlobalsValues(envVars, fileEnv, stage.file);
		this._setDraft(resolved);

		await this._ctx.events.emit("globalsHooking");

		if (this._customGlobalsHook) {
			await this._customGlobalsHook({
				options: this._draft as ExtractGlobals<TGlobals>,
				runtime: this._ctx.services.runtime.globalsContext(this._ctx),
				tools: this._ctx.services.tools.globalsContext(this._ctx),
				snapshot: this._ctx.services.snapshot.snapshotContext(this._ctx)
			})
		}

		this._setResolved(resolved);
		this._clearDraft();
	}

	/**
	 * Build indexes for global options.
	 *
	 * Creates:
	 * - envIndex.byEnv → ENV variable → (group, option)
	 * - flagIndex.byKey → CLI flag → (group, option, metadata)
	 *
	 * Validation rules:
	 * - ENV variables must be unique across all globals
	 * - CLI flags (long, short, aliases) must be unique
	 *
	 * Supports:
	 * - long flags (--flag)
	 * - short flags (-f)
	 * - aliases (short or long)
	 *
	 * Group names are preserved in both indexes because they define the parent
	 * bucket later used by parser storage and runtime globals facts.
	 *
	 */
	private _resolveIndexes() {

		const decl = this._dict;

		for (const groupName in decl.options) {

			const group = decl.options[groupName];

			for (const optionName in group) {

				const opt = group[optionName];
				if (!opt) continue;

				// ENV index
				// Module globals declare no environment variable: they are
				// never indexed, so they can neither collide with another
				// environment binding nor be resolved from the environment.
				if (opt.env !== undefined) {
					if (decl.envIndex.byEnv[opt.env]) {
						this._ctx.events.throw('globalsDuplicateEnv', {
							details: [
								`${opt.env}`
							]
						})
					}
					decl.envIndex.byEnv[opt.env] = {
						env: opt.env,
						groupName,
						optionName
					};
				}

				this._resolveAllowedValues(groupName, optionName, opt);

				if (!opt.cli) continue;

				if (Array.isArray(opt.cli)) {

					for (const flag of opt.cli) {
						this._addFlagIndex(groupName, optionName, flag);
					}
				} else {
					this._addFlagIndex(groupName, optionName, opt.cli);
				}
			}
		}
	}

	/**
	 * Compute the closed value set of one global option.
	 *
	 * Rules:
	 * - no CLI flag: open, nothing stored;
	 * - preset flags only: `default` and every preset `value`;
	 * - input flags: closed only when each one declares `choices`,
	 *   then `default`, preset values and all choices.
	 *
	 * `default` is always part of a closed set by construction.
	 * Each value is stored once, in declaration order.
	 *
	 * Declaration errors:
	 * - `choices` on a preset flag, also forbidden by types (globalsInvalidChoices);
	 * - a choice whose type differs from the type of `default`:
	 *   user input is cast to that type, so such a choice could
	 *   never be selected (globalsInvalidChoices);
	 * - a preset value whose type differs from the type of `default`:
	 *   `default` defines the option type, and the environment or the
	 *   stage file could never produce such a value (globalsInvalidPreset).
	 */
	private _resolveAllowedValues(
		groupName: string,
		optionName: string,
		opt: EffectiveGlobalsGroupShape[string]
	): void | never {

		const key = `${groupName}.${optionName}`;
		const flags = opt.cli === undefined
			? []
			: Array.isArray(opt.cli)
				? opt.cli
				: [opt.cli];

		if (flags.length === 0) return;

		const allowed: ParsedOptionValue[] = [opt.default];
		let closed = true;

		for (const flag of flags) {

			const flagName = `--${flag.long}`;

			if ("valueHint" in flag && flag.valueHint !== undefined) {

				if (flag.choices === undefined) {
					closed = false;
					continue;
				}

				for (const choice of flag.choices) {
					if (typeof choice !== typeof opt.default) {
						this._ctx.events.throw('globalsInvalidChoices', {
							details: [key, flagName, `choice: ${String(choice)}`, `expected: ${typeof opt.default}`]
						});
					}
					if (!allowed.includes(choice)) allowed.push(choice);
				}
				continue;
			}

			// Forbidden by types; also rejects untyped declarations.
			if (Object.hasOwn(flag, "choices")) {
				this._ctx.events.throw('globalsInvalidChoices', {
					details: [key, flagName, "choices require a valueHint flag"]
				});
			}

			if (typeof flag.value !== typeof opt.default) {
				this._ctx.events.throw('globalsInvalidPreset', {
					details: [key, flagName, `value: ${String(flag.value)}`, `expected: ${typeof opt.default}`]
				});
			}

			if (!allowed.includes(flag.value)) allowed.push(flag.value);
		}

		if (closed) {
			this._allowedValues.set(key, allowed);
		}
	}

	/**
	 * Check a value against the closed set of its option.
	 */
	private _checkAllowedValue(
		key: string,
		value: ParsedOptionValue,
		raw: string,
		source: string
	): GlobalValueCheck {
		const allowed = this._allowedValues.get(key);

		if (allowed !== undefined && !allowed.includes(value)) {
			return {
				ok: false,
				reason: "value",
				values: {
					value: raw,
					option: key,
					source,
					allowed: allowed.map(entry => String(entry)).join(", ")
				}
			};
		}

		return { ok: true, value };
	}

	/**
	 * Cast a raw stage file or environment value, then check it
	 * against the closed set of its option.
	 */
	private _checkRawValue(
		key: string,
		raw: string,
		defaultValue: OptionDefault,
		source: string
	): GlobalValueCheck {
		const cast = this._ctx.helpers.core.castEnvValue(raw, defaultValue);

		if (!cast.ok) {
			return {
				ok: false,
				reason: "type",
				values: { expected: cast.expected, value: raw, option: key, source }
			};
		}

		return this._checkAllowedValue(key, cast.value, raw, source);
	}

	/**
	 * Unwrap a check for the current invocation (environment, CLI):
	 * an invalid value stops the run.
	 */
	private _requireValue(check: GlobalValueCheck): ParsedOptionValue | never {
		if (check.ok) return check.value;

		if (check.reason === "type") {
			return this._ctx.events.throw('globalsInvalidType', { values: check.values });
		}

		return this._ctx.events.throw('globalsInvalidValue', { values: check.values });
	}

	/**
	 * Resolve a persisted stage file value: an invalid value is reported
	 * as a warning and ignored, so the application can still run a
	 * repair command (e.g. reset its configuration file).
	 */
	private async _resolveFileValue(
		key: string,
		raw: string,
		defaultValue: OptionDefault,
		source: string
	): Promise<ParsedOptionValue | undefined> {
		const check = this._checkRawValue(key, raw, defaultValue, source);

		if (check.ok) return check.value;

		if (check.reason === "type") {
			await this._ctx.events.warn('globalsInvalidFileType', { values: check.values });
		} else {
			await this._ctx.events.warn('globalsInvalidFileValue', { values: check.values });
		}

		return undefined;
	}

	/**
	 * Check a CLI value.
	 *
	 * Preset values belong to the closed set by construction.
	 * A user value (valueHint) arrives as a string: it is cast only
	 * for boolean and numeric options, string input is kept verbatim.
	 */
	private _resolveCliValue(
		key: string,
		cliValue: ParsedOptionValue,
		defaultValue: OptionDefault
	): ParsedOptionValue | never {
		const allowed = this._allowedValues.get(key);

		if (allowed?.includes(cliValue)) {
			return cliValue;
		}

		if (
			typeof cliValue === "string"
			&& (typeof defaultValue === "boolean" || typeof defaultValue === "number")
		) {
			return this._requireValue(this._checkRawValue(key, cliValue, defaultValue, "cli"));
		}

		return this._requireValue(this._checkAllowedValue(key, cliValue, String(cliValue), "cli"));
	}

	private _addFlagIndex(groupName: string, optionName: string, flag: CLIFlag<string, ParsedOptionValue>) {

		const longRawkey = `--${flag.long}`;
		if (this._dict.flagIndex.byKey[longRawkey]) {
			this._ctx.events.throw('globalsDuplicateFlag', {
				details: [
					`${longRawkey}`
				]
			});
		}
		this._dict.flagIndex.byKey[longRawkey] = {
			key: flag.long,
			raw: longRawkey,
			kind: 'long',
			groupName,
			optionName,
			cliOption: flag
		};

		if (flag.short) {
			const shortRawkey = `-${flag.short}`;
			if (this._dict.flagIndex.byKey[shortRawkey]) {
				this._ctx.events.throw('globalsDuplicateFlag', {
					details: [
						`${flag.short}`
					]
				});
			}
			this._dict.flagIndex.byKey[shortRawkey] = {
				key: flag.short,
				raw: shortRawkey,
				kind: 'short',
				groupName,
				optionName,
				cliOption: flag
			};
		}

		if (flag.aliases) {
			for (const alias of flag.aliases) {
				if (alias.length === 1) {
					const shortAliasRawKey = `-${alias}`;
					if (this._dict.flagIndex.byKey[shortAliasRawKey]) {
						this._ctx.events.throw('globalsDuplicateFlag', {
							details: [
								`${shortAliasRawKey}`
							]
						});
					}
					this._dict.flagIndex.byKey[shortAliasRawKey] = {
						key: alias,
						raw: shortAliasRawKey,
						kind: 'short',
						groupName,
						optionName,
						cliOption: flag
					};
				} else {
					const longAliasRawKey = `--${alias}`
					if (this._dict.flagIndex.byKey[longAliasRawKey]) {
						this._ctx.events.throw('globalsDuplicateFlag', {
							details: [
								`${longAliasRawKey}`
							]
						});
					}
					this._dict.flagIndex.byKey[longAliasRawKey] = {
						key: alias,
						raw: longAliasRawKey,
						kind: 'long',
						groupName,
						optionName,
						cliOption: flag
					};
				}
			}
		}
	}

	/**
	 * Resolve all global values.
	 *
	 * Resolution order per option:
	 * 1. Default value
	 * 2. ENV file override
	 * 3. ENV variable override
	 * 4. CLI override (highest priority)
	 *
	 * Important:
	 * - CLI values are already parsed and normalized by ParserManager
	 * - Final values are stored grouped by global group
	 * - ENV remains the canonical declaration source even when CLI flags are exposed
	 *
	 * @param envVars - Environment variables from bootstrap
	 * @param fileEnv - Parsed ENV file values
	 * @returns RuntimeGlobalsDraft
	 */
	private async _resolveGlobalsValues(
		envVars: Record<string, string | undefined>,
		fileEnv: Record<string, string>,
		stageFile: string
	): Promise<RuntimeGlobalsDraft> {

		const decl = this._dict;
		const resolved: RuntimeGlobalsDraft = {};
		const parserContext = this._ctx.parser.getContext();

		const cliGlobals = parserContext.globals ?? {};

		for (const groupName in decl.options) {

			const group = decl.options[groupName];

			for (const optionName in group) {

				const opt = group[optionName];
				if (!opt) continue;

				const envKey = opt.env;
				const defaultValue = opt.default;
				const key = `${groupName}.${optionName}`;

				resolved[groupName] ??= {};
				resolved[groupName][optionName] = defaultValue;

				// ENV FILE override (persisted state: invalid value is a warning, ignored)
				const fileValue = envKey === undefined ? undefined : fileEnv[envKey];
				if (fileValue !== undefined) {
					const fileResolved = await this._resolveFileValue(key, fileValue, defaultValue, `stage file ${stageFile}`);
					if (fileResolved !== undefined) resolved[groupName][optionName] = fileResolved;
				}

				// ENV VAR override (current invocation: invalid value stops the run)
				const envValue = envKey === undefined ? undefined : envVars[envKey];
				if (envValue !== undefined) {
					resolved[groupName][optionName] = this._requireValue(this._checkRawValue(key, envValue, defaultValue, `env ${envKey}`));
				}

				// CLI override
				const cliValue = cliGlobals[groupName]?.[optionName];
				if (cliValue !== undefined) {
					resolved[groupName][optionName] = this._resolveCliValue(key, cliValue, defaultValue);
				}

			}

		}

		return resolved;
	}

	/**
	 * Validate globals ENV declarations against stage ENV declarations.
	 *
	 * Rule:
	 * - A global ENV key must NOT collide with a stage ENV key
	 *
	 * This prevents:
	 * - ambiguous resolution sources
	 * - undefined override behavior
	 *
	 */
	private _validateGlobalsVsStageEnv(stage: RuntimeStageFacts): void | never {
		const runtimeStage = stage.name;
		const globalsEnvIndex = this._dict.envIndex.byEnv;
		const stageEnvIndex = this._ctx.stages.getDict().envIndex.byStage[runtimeStage];
		const stageEnv = stageEnvIndex?.byEnv ?? {};

		for (const env in globalsEnvIndex) {

			if (stageEnv[env]) {
				this._ctx.events.throw('globalsConflictEnv', {
					details: [`${env}`, `stage: ${runtimeStage}`]
				})
			}

		}
	}

	/**
	 * Register a custom globals hook.
	 *
	 * Notes:
	 * - Builtin globals remain declaration-owned by the core
	 * - Hook operates after values are resolved and before final freezing
	 * - Hook is runtime-facing only, not a declaration mutation point
	 *
	 * @param hook - GlobalsHook implementation
	 */
	public customHook(hook: GlobalsHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp, ExtractGlobals<TGlobals>>) {
		this._customGlobalsHook = hook;
	}
}
