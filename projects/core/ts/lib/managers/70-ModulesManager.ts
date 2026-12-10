import {
	Context,
	ActionHook,
	RuntimeActionHook,
	ModuleHook,
	RuntimeHook
} from "@contexts";

import {
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreModulesShapeDecl,
	CoreStagesShape,
	RuntimeModuleFacts,
	ModuleInfos,
	CLIFlag,
	BuiltinActions,
	CustomActions,
	BuiltinActionFlags,
	CustomActionFlags,
	BuiltinModuleKey,
	CustomModuleKey,
	BuiltinModuleFlags,
	CustomModuleFlags,
	ParsedOptionValue,
	ActionInfos,
	BuiltinModuleWithOptionsKey,
	CustomModuleWithOptionsKey,
	RuntimeModuleDraft,
	RuntimeGlobalsFacts,
	RuntimeCoreEvent,
	UsageRoute,
	ModuleFlagIndexEntry,
	ActionFlagIndexEntry,
	RuntimeAppShape,
	CoreChannelsShape,
	CoreTextsShape,
	ModuleIndex
} from "@types";

import { FinalModules } from "@data";

import { helpAction, versionAction } from "@data/modules";

/**
 * NOTE: V0.1: Setup runner() real behavior with ignoring parserIssues and sending to help: OK
 *
 * NOTE: V0.1: write a real usable help module which should show at least a good usage, and details for module/action: OK
 *
 * TODO: V0.1: Polish the entire class
 *
 * TODO: V0.1: Review the full class and deps for validating v0.1
 */

/**
 * ModulesManager
 *
 * Central runtime resolver for modules and actions.
 *
	 * Responsibilities:
	 * - Build module/action indexes (names, aliases, flags)
	 * - Validate module structure (actions vs defaultAction vs singleAction)
	 * - Resolve runtime module/action from parser state and parsed CLI context
	 * - Handle builtin overrides (help/version)
	 * - Execute module-level hooks (pre-action)
	 * - Provide the action runner execution entrypoint used by engines
 *
	 * Position in lifecycle:
	 * - Executes AFTER globals resolution
	 * - Consumes ParserManager state and output
	 * - Produces RuntimeModuleFacts
	 * - Delegates final execution to action hooks (userland)
 *
	 * Core concepts:
	 * - Modules define execution domains
	 * - Actions define executable units
	 * - Flags are scoped (module vs action)
	 * - Parsing is left-to-right only, with no rewind/backtracking
	 * - Runtime resolution is deterministic and immutable after freeze
 *
	 * Execution model:
	 * - Resolve runtime → determine moduleName/moduleFlags/actionName/actionFlags/args
	 * - Execute optional module hook
	 * - Runner executes action hook
	 * - Core stops here → userland takes control
 *
	 * Special behaviors:
	 * - Builtin override via globals (help/version)
	 * - Single module mode (__defaultModule__)
	 * - Fallback to help on parser issues
	 * - Encodes defaultAction vs singleAction vs explicit actions semantics
 *
 * Design principles:
 * - Strict separation between resolution and execution
 * - No runtime mutation after freeze
 * - Hooks provide extension points without breaking invariants
 * - Core remains minimal, userland owns business logic
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTexts
 */
export class ModulesManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	private _dict: CoreModulesShapeDecl<TModules>;
	private _draft?: RuntimeModuleDraft | undefined;
	private _resolved?: RuntimeModuleFacts;


	/**
	 * Builtin module hooks registry.
	 */
	private _builtinModuleHooks: {
		[M in BuiltinModuleWithOptionsKey<TModules>]?: ModuleHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			BuiltinModuleFlags<TModules, M>
		>
	} = {};

	/**
	 * Custom module hooks registry.
	 */
	private _customModuleHooks: {
		[M in CustomModuleWithOptionsKey<TModules>]?: ModuleHook<
			TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
			CustomModuleFlags<TModules, M>
		>
	} = {};

	/**
	 * Before action runtime hook.
	 */
	private _beforeActionHook?: RuntimeHook<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>;

	/**
	 * After action runtime hook.
	 */
	private _afterActionHook?: RuntimeHook<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>;

	/**
	 * Builtin action hooks registry.
	 */
	private _builtinActionHooks: {
		[M in BuiltinModuleKey]?: {
			[A in keyof BuiltinActions<M>]?: ActionHook<
				TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
				BuiltinActionFlags<M, A>
			>
		}
	} = {};

	/**
	 * Custom action hooks registry.
	 */
	private _customActionHooks: {
		[M in CustomModuleKey<TModules>]?: {
			[A in keyof CustomActions<TModules, M>]?: ActionHook<
				TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
				CustomActionFlags<TModules, M, A>
			>
		}
	} = {};

	/**
	 * Constructor.
	 *
	 * Initializes the mutable module declaration container.
	 *
	 * Actual index building and builtin action registration are deferred to `init()`
	 * so the manager stays consistent with the rest of the core initialization flow.
	 *
	 * @param ctx - Global execution context
	 * @param modulesDict - Final modules declaration
	 */
	private constructor(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		modules: FinalModules<TModules>
	) {

		this._ctx = ctx;
		this._dict = {
			modules,
			moduleIndex: { byName: {}, byAlias: {} },
			actionIndex: { byModule: {} },
			flagIndex: { module: {}, action: {} }
		} satisfies CoreModulesShapeDecl<TModules>;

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
		modules: FinalModules<TModules>
	): ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new ModulesManager(ctx, modules);
	}
	/**
	 * Finalize declaration-time preparation for the modules brick.
	 *
	 * This phase:
	 * - builds all lookup indexes used at runtime
	 * - registers builtin action hooks owned by the core
	 * - freezes the declaration dictionary once preparation is complete
	 *
	 * It must run exactly once during core initialization before any runtime
	 * module/action resolution is attempted.
	 */
	public init: () => Promise<void> = async (): Promise<void> => {
		await this._resolveIndexes();

		// Register builtin actions
		this._registerBuiltinActionHook('help', '__defaultAction__', helpAction());
		this._registerBuiltinActionHook('version', '__defaultAction__', versionAction());

		this._freezeDict();
	};

	/**
	 * Freeze the internal declaration dictionary once indexes and builtins are ready.
	 */
	private _freezeDict() {
		this._dict = this._ctx.helpers.core.deepFreeze(this._dict);
	}

	/**
	 * Return a read-only snapshot of the full module declaration dictionary.
	 *
	 * A defensive clone is returned to preserve manager encapsulation.
	 */
	public getDict(): Readonly<CoreModulesShapeDecl<TModules>> {
		const dict = this._ctx.helpers.core.deepClone(this._dict);
		this._ctx.helpers.core.deepFreeze(dict)
		return dict;
	}

	/**
	 * Store the mutable runtime module draft before finalization.
	 */
	private _setDraft(state: RuntimeModuleDraft) {
		this._draft = state;
	}

	/**
	 * Return the current mutable runtime module draft.
	 */
	public getDraft(): RuntimeModuleDraft {
		if (!this._draft) {
			this._ctx.events.throw('modulesMissingDraft');
		}

		return this._draft;
	}

	/**
	 * Clear the mutable runtime draft once resolution has completed.
	 */
	private _clearDraft() {
		this._draft = undefined;
	}

	/**
	 * Freeze and persist the final immutable runtime module facts.
	 */
	private _setResolved(state: RuntimeModuleDraft): void | never {
		if (this._resolved) {
			this._ctx.events.throw('modulesAlreadyResolved');
		}

		this._resolved = this._ctx.helpers.core.deepClone(state);
		this._resolved = this._ctx.helpers.core.deepFreeze(this._resolved);
	}

	/**
	 * Return the final immutable runtime module facts.
	 *
	 * This is the post-resolution snapshot consumed by the runner and by any
	 * runtime surface that needs the selected module/action tuple.
	 */
	public getResolved(): RuntimeModuleFacts {
		if (!this._resolved) {
			this._ctx.events.throw('modulesMissingResolved');
		}
		return this._resolved;
	}

	/**
	 * Indicates if state is resolved.
	 */
	public isResolved(): boolean {
		return !!this._resolved;
	}

	// -----------------------------------------------------
	// INDEX BUILDING
	// -----------------------------------------------------

	/**
	 * Get module entries as typed tuples.
	 */
	private _getModuleEntries(): Array<[string, ModuleInfos]> {
		return Object.entries(this._dict.modules) as Array<[string, ModuleInfos]>;
	}


	/**
	 * Validate module coexistence and build module-related indexes.
	 *
	 * Builds (keys are dotted module paths, sub-modules included):
	 * - Module name and alias indexes.
	 * - Action name and alias indexes.
	 * - Module-level and action-level flag indexes.
	 *
	 * When the implicit "__defaultModule__" entry is present,
	 * additional modules are allowed only if they expose
	 * a declarative global entry point.
	 *
	 * This rule applies equally to builtin and custom modules.
	 *
	 * This step operates exclusively on declarations and
	 * prepares the lookup structures used during runtime
	 * module and action resolution.
	 */
	private async _resolveIndexes() {

		const modules = this._getModuleEntries();
		const hasDefaultModule = modules.some(
			([name]) => name === "__defaultModule__"
		);

		if (hasDefaultModule) {

			for (const [moduleName, module] of modules) {

				if (moduleName === "__defaultModule__") continue;

				if (module.defaultAction?.__defaultAction__?.global) {
					continue;
				}

				this._ctx.events.throw('modulesConflictModule', {
					details: [
						`module: ${moduleName}`
					]
				});
			}
		}

		for (const [moduleName, module] of modules) {
			if (!module) continue;

			await this._resolveModuleIndexes("", moduleName, module);
		}
	}

	/**
	 * Index a module and, for a container, its sub-modules.
	 *
	 * Every index is keyed by the canonical dotted path of the
	 * module ("workspaces.exclusions"). Aliases are keyed by the
	 * parent path followed by the alias ("workspaces.ex").
	 *
	 * Containers are only indexed by name and alias: they have
	 * no flags and no actions. Leaves get their flag and action
	 * indexes under their path.
	 *
	 * The tree shape (depth, container keys, names) is validated
	 * by buildModules before managers exist.
	 *
	 * @param parentPath - Canonical path of the parent container ("" at top level)
	 * @param moduleName - Module key within its parent
	 * @param module - Module declaration
	 */
	private async _resolveModuleIndexes(
		parentPath: string,
		moduleName: string,
		module: ModuleInfos
	) {
		const path = parentPath === "" ? moduleName : `${parentPath}.${moduleName}`;
		const aliasPrefix = parentPath === "" ? "" : `${parentPath}.`;

		this._dict.moduleIndex.byName[path] = module;

		if (module.aliases) {
			for (const alias of module.aliases) {
				this._dict.moduleIndex.byAlias[`${aliasPrefix}${alias}`] = path;
			}
		}

		if ("modules" in module && module.modules) {
			for (const [subModuleName, subModule] of Object.entries(module.modules)) {
				if (!subModule) continue;

				await this._resolveModuleIndexes(path, subModuleName, subModule);
			}
			return;
		}

		await this._resolveModuleFlags(path, module);

		await this._resolveActionIndexes(path, module);
	}

	/**
	 * Extract canonical action entries from a module declaration.
	 *
	 * Supports named actions, default actions and single actions.
	 * Default actions with global entry points use the same
	 * defaultAction container as ordinary default actions.
	 *
	 * Returns an empty collection when no action container
	 * is declared.
	 */
	private _getActionEntries(
		module: ModuleInfos
	): Array<[string, ActionInfos]> {

		if ("actions" in module && module.actions) {
			return Object.entries(module.actions);
		}

		if ("defaultAction" in module && module.defaultAction) {
			return [["__defaultAction__", module.defaultAction.__defaultAction__]];
		}

		if ("singleAction" in module && module.singleAction) {
			return [["__singleAction__", module.singleAction.__singleAction__]];
		}

		return [];
	}

	/**
	 * Validate action container compatibility within a module.
	 *
	 * Action containers are optional.
	 * A module cannot declare multiple action container
	 * forms simultaneously.
	 *
	 * This validation checks container conflicts rather than
	 * requiring an action declaration.
	 */
	private _validateActionContainer(moduleName: string, module: ModuleInfos): void | never {
		const hasActions = "actions" in module && !!module.actions;
		const hasDefaultAction = "defaultAction" in module && !!module.defaultAction;
		const hasSingleAction = "singleAction" in module && !!module.singleAction;

		const count =
			Number(hasActions) +
			Number(hasDefaultAction) +
			Number(hasSingleAction);

		if (count > 1) {
			this._ctx.events.throw('modulesConflictAction', {
				details: [
					`module: ${moduleName}`
				]
			});
		}
	}

	// -----------------------------------------------------
	// ACTION INDEX
	// -----------------------------------------------------

	/**
	 * Build action indexes for a module.
	 *
	 * Includes:
	 * - action name resolution
	 * - alias resolution
	 * - action flags indexing
	 *
	 * The action container may come from:
	 * - `actions`
	 * - `defaultAction`
	 * - `singleAction`
	 */
	private async _resolveActionIndexes(
		moduleName: string,
		module: ModuleInfos
	) {

		this._validateActionContainer(moduleName, module);

		this._dict.actionIndex.byModule[moduleName] = {
			byName: {},
			byAlias: {}
		};

		const container =
			"actions" in module
				? module.actions
				: "defaultAction" in module
					? module.defaultAction
					: module.singleAction;

		if (!container) return;

		for (const [actionName, action] of this._getActionEntries(module)) {
			if (!action) continue;

			const nameIndex = this._dict.actionIndex.byModule[moduleName].byName;
			nameIndex[actionName] = action;

			if (action.aliases) {
				for (const alias of action.aliases) {
					this._dict.actionIndex.byModule[moduleName].byAlias[alias] = actionName;
				}
			}

			this._resolveActionFlags(moduleName, actionName, action.options);
		}
	}

	// -----------------------------------------------------
	// MODULE FLAGS
	// -----------------------------------------------------

	/**
	 * Build module-level flags index.
	 *
	 * Only applies to modules with explicit "actions" container.
	 */
	private async _resolveModuleFlags(
		moduleName: string,
		module: ModuleInfos
	) {

		if ("actions" in module) {

			if (!module.options) return;

			this._dict.flagIndex.module ??= {};
			this._dict.flagIndex.module[moduleName] ??= { byKey: {} };

			const index = this._dict.flagIndex.module[moduleName].byKey;

			for (const [optionName, option] of Object.entries(module.options)) {

				// const option = module.options[optionName];
				if (!option) continue;

				const longFlag = `--${option.long}`;
				if (index[longFlag]) this._ctx.events.throw('moduleDuplicateFlag', {
					details: [
						`module: ${moduleName}`,
						`flag: ${longFlag}`
					]
				});

				const entry: ModuleFlagIndexEntry = {
					scope: "module",
					module: moduleName,
					optionName
				}

				index[longFlag] = entry;

				if (option.short) {
					const shortFlag = `-${option.short}`;
					if (index[shortFlag]) this._ctx.events.throw('moduleDuplicateFlag', {
						details: [
							`module: ${moduleName}`,
							`flag: ${shortFlag}`
						]
					});
					index[shortFlag] = entry;
				}

				if (option.aliases?.length) {
					for (const alias of option.aliases) {
						const aliasFlag = alias.length === 1 ? `-${alias}` : `--${alias}`;
						if (index[aliasFlag]) this._ctx.events.throw('moduleDuplicateFlag', {
							details: [
								`module: ${moduleName}`,
								`flag: ${aliasFlag}`
							]
						});
						index[aliasFlag] = entry;

					}
				}
			}
		}
	}

	// -----------------------------------------------------
	// ACTION FLAGS
	// -----------------------------------------------------

	/**
	 * Build action-level flags index.
	 */
	private _resolveActionFlags(
		moduleName: string,
		actionName: string,
		options?: Record<string, CLIFlag>
	) {

		if (!options) return;

		this._dict.flagIndex.action ??= {};
		this._dict.flagIndex.action[moduleName] ??= {};
		this._dict.flagIndex.action[moduleName][actionName] ??= { byKey: {} };

		const index = this._dict.flagIndex.action[moduleName][actionName].byKey;
		for (const [optionName, option] of Object.entries(options)) {

			const entry: ActionFlagIndexEntry = {
				scope: "action",
				module: moduleName,
				action: actionName,
				optionName
			}
			// const option = module.options[optionName];
			if (!option) continue;

			const longFlag = `--${option.long}`;
			if (index[longFlag]) this._ctx.events.throw('actionDuplicateFlag', {
				details: [
					`module: ${moduleName}`,
					`action: ${actionName}`,
					`flag: ${longFlag}`
				]
			});


			index[longFlag] = entry;

			if (option.short) {
				const shortFlag = `-${option.short}`;
				if (index[shortFlag]) this._ctx.events.throw('actionDuplicateFlag', {
					details: [
						`module: ${moduleName}`,
						`action: ${actionName}`,
						`flag: ${shortFlag}`
					]
				});
				index[shortFlag] = entry;
			}

			if (option.aliases?.length) {
				for (const alias of option.aliases) {
					const aliasFlag = alias.length === 1 ? `-${alias}` : `--${alias}`;
					if (index[aliasFlag]) this._ctx.events.throw('actionDuplicateFlag', {
						details: [
							`module: ${moduleName}`,
							`action: ${actionName}`,
							`flag: ${aliasFlag}`
						]
					});
					index[aliasFlag] = entry;

				}
			}
		}
	}

	// -----------------------------------------------------
	// RESOLVE ENTRYPOINT
	// -----------------------------------------------------

	/**
	 * Resolve a module selected through its global option.
	 *
	 * Only explicitly declared module entry points
	 * are considered.
	 */
	private _resolveGlobalModule(
		globals: RuntimeGlobalsFacts,
		moduleIndex: ModuleIndex
	): string | null {

		for (const groupName of ["core", "actions"]) {

			const group = globals[groupName];

			if (!group) continue;

			for (const [optionName, value] of Object.entries(group)) {

				if (value !== true) continue;

				if (this._ctx.helpers.modules.isGlobalModule(
					moduleIndex,
					groupName,
					optionName
				)) {
					return optionName;
				}
			}
		}

		return null;
	}
	/**
	 * Detect single-module runtime mode.
	 *
	 * In this mode the core bypasses explicit module/action resolution and
	 * routes directly to `__defaultModule__` + `__singleAction__`.
	 */
	private _isSingleModuleRuntime(): boolean {
		return "__defaultModule__" in this._dict.modules;
	}

	/**
	 * Resolve runtime module/action facts.
	 *
	 * Steps:
	 * - Compute runtime (module + action + options + args)
	 * - Execute module hook (if any)
	 * - Freeze and finalize
	 *
	 * This method only builds module facts. Final action execution remains
	 * deferred to `runner()`, which is called later by the selected engine.
	 */
	public async resolve(): Promise<void> {
		const draft = await this._resolveRuntime();

		this._setDraft(draft);

		await this._executeModuleHook(draft);

		this._setResolved(
			this._ctx.helpers.core.deepClone(draft)
		);

		this._clearDraft();
	}
	// -----------------------------------------------------
	// RUNTIME RESOLUTION
	// -----------------------------------------------------

	/**
	 * Construct an independent mutable module runtime draft.
	 *
	 * Resolution order:
	 * - Declarative global module entry point selection.
	 * - Implicit single-action execution.
	 * - Standard module and action parsing.
	 *
	 * Consumes immutable parser snapshots and creates
	 * independent mutable option dictionaries and arguments.
	 *
	 * The resulting draft can be modified by the module
	 * hook without affecting any published parser snapshot.
	 */
	private async _resolveRuntime(): Promise<RuntimeModuleDraft> {
		const parser = this._ctx.parser;
		const dict = this.getDict();

		const moduleFlags = this._dict.flagIndex.module;
		const actionFlags = this._dict.flagIndex.action;
		const modulesHelpers = this._ctx.helpers.modules;

		// Flag indexes are built for the SELECTED module/action only,
		// once the parser has resolved its keyword: flags declared by
		// another module or action are unknown here.
		const moduleFlagIndex = (moduleName: string) =>
			modulesHelpers.buildModuleFlagIndex(dict.moduleIndex, moduleFlags, moduleName);

		const actionFlagIndex = (moduleName: string, actionName: string) =>
			modulesHelpers.buildActionFlagIndex(dict.moduleIndex, actionFlags, moduleName, actionName);

		const globalModule = this._resolveGlobalModule(
			this._ctx.globals.getResolved(),
			dict.moduleIndex
		);


		if (globalModule) {
			await parser.resolveModule(
				dict.moduleIndex,
				dict.actionIndex,
				undefined,
				actionFlagIndex,
				globalModule
			);

			const parsed = parser.getContext();
			return {
				moduleName: parsed.module!,
				moduleOptions: {},
				actionName: parsed.action!,
				actionOptions: { ...parsed.actionOptions },
				args: [...(parsed.args ?? [])]
			};
		}

		if (this._isSingleModuleRuntime()) {
			parser.finalizeArgsPhase();

			const parsed = parser.getContext();

			return {
				moduleName: "__defaultModule__",
				moduleOptions: {},
				actionName: "__singleAction__",
				actionOptions: {},
				args: [...(parsed.args ?? [])]
			};
		}

		await parser.resolveModule(
			dict.moduleIndex,
			dict.actionIndex,
			moduleFlagIndex,
			actionFlagIndex
		);


		const parsed = parser.getContext();

		return {
			moduleName: parsed.module ?? "",
			moduleOptions: { ...parsed.moduleOptions },
			actionName: parsed.action ?? "",
			actionOptions: { ...parsed.actionOptions },
			args: [...(parsed.args ?? [])]
		};

	}

	private _resolveUsageRoute(events: RuntimeCoreEvent<string>[]): UsageRoute {
		if (events.length !== 1) { return "fullUsage"; }
		const event = events[0]!;
		switch (event.name) {
			case 'core.parser.unknown.module':
				return "allModulesUsage";
			case 'core.parser.missing.module':
				return "allModulesUsage";
			case 'core.parser.missing.sub.module':
				return "moduleUsage";
			case 'core.parser.unknown.sub.module':
				return "moduleUsage";
			case 'core.parser.unknown.action':
				return "moduleUsage";
			case 'core.parser.missing.action':
				return "moduleUsage";
			case 'core.parser.unknown.global.flag':
				return "flagUsage";
			case 'core.parser.unknown.module.flag':
				return "moduleUsage";
			case 'core.parser.unknown.action.flag':
				return "actionUsage";
			case 'core.parser.duplicate.flag':
				return "flagUsage";
			case 'core.parser.missing.flag.value':
				return "flagUsage";
			case 'core.parser.unexpected.flag.value':
				return "flagUsage";
			case 'core.parser.invalid.short.group':
				return "flagUsage";
			default: return "fullUsage";
		}
	}

	public usage: (issues: RuntimeCoreEvent<string>[]) => Promise<void> = async (issues) => {
		const hasIssues = issues.length > 0;
		// If no warning  get out and continue
		if (!hasIssues) return;
		const mode = "__defaultModule__" in this._ctx.services.snapshot.snapshotContext(this._ctx).modules ? 'single' : 'modular';

		const bootstrap = this._ctx.bootstrap.getResolved();

		const bin = bootstrap.script.ext === "js" ? "node" : "tsx"
		const script = bin + " " + bootstrap.script.file;

		const route = this._resolveUsageRoute(issues);
		const firstIssue = issues[0]!;

		const helpCli = mode === 'single'
			? `${script} --help`
			: `${script} help`;

		// Usage hints print the module path as typed on the command line
		// ("workspaces exclusions"), so they can be copied after `help`.
		const module = this._ctx.helpers.modules.moduleCommand(this._ctx.modules.getResolved().moduleName);
		const action = this._ctx.modules.getResolved().actionName;

		const fullUsageMode = mode === "single" ? 'parserUsageSingle' : 'parserUsageModular';

		switch (route) {
			case 'fullUsage': return this._ctx.events.throw(fullUsageMode, { values: { helpCli } })
			case 'allModulesUsage': return this._ctx.events.throw('parserUsageAllModules', { values: { helpCli, module } });
			case 'moduleUsage': return this._ctx.events.throw('parserUsageModule', { values: { helpCli, module } });
			case 'actionUsage': {
				if (action === "__defaultAction__") return this._ctx.events.throw('parserUsageModule', { values: { helpCli, module } });
				return this._ctx.events.throw('parserUsageAction', { values: { helpCli, module, action } });
			}
			case 'flagUsage': {
				const flag = firstIssue.values?.flag;
				const scope = firstIssue.values?.scope;

				if (flag === undefined || scope === undefined) return this._ctx.events.throw(fullUsageMode, { values: { helpCli } });

				switch (scope) {
					case 'globals': return this._ctx.events.throw('parserUsageGlobalFlag', { values: { helpCli, flag } });
					case 'module': return this._ctx.events.throw('parserUsageModuleFlag', { values: { helpCli, flag, module } });
					case 'action': {
						if (action === "__defaultAction__") return this._ctx.events.throw('parserUsageModuleFlag', { values: { helpCli, flag, module } });
						return this._ctx.events.throw('parserUsageActionFlag', { values: { helpCli, flag, module, action } });
					}
					default: return this._ctx.events.throw(fullUsageMode, { values: { helpCli } });
				}
			}
			default: return this._ctx.events.throw(fullUsageMode, { values: { helpCli } });
		}
	}

	// -----------------------------------------------------
	// RUNNER
	// -----------------------------------------------------

	/**
	 * Execute resolved action.
	 *
	 * Behavior:
	 * - If parser issues exist → fallback to internal usage modules method
	 * - Resolve corresponding action hook
	 * - Execute hook with runtime context
	 * - Centralize the final redirection logic before userland execution
	 * - Encode help fallback and final action selection semantics in one place
	 *
	 * This is the final step of the core.
	 * After this, execution is fully delegated to userland.
	 *
	 */
	public runner: () => Promise<void> = async () => {

		const issues = this._ctx.events.getFilteredEvents({ phase: "parser", level: "warning" });
		await this._ctx.modules.usage(issues);


		const resolved = this._ctx.modules.getResolved();
		const moduleName = resolved.moduleName;
		const actionName = resolved.actionName;
		const hook = this._ctx.modules.getActionHook(moduleName, actionName);


		if (!hook) {
			this._ctx.events.throw('modulesMissingActionHook', {
				values: { module: moduleName, action: actionName }
			});
		}

		const runtimeCtx = Object.freeze({
			tools: this._ctx.services.tools.actionContext(this._ctx),
			runtime: this._ctx.services.runtime.actionContext(this._ctx),
			snapshot: this._ctx.services.snapshot.snapshotContext(this._ctx),
			live: Object.freeze({
				events: this._ctx.events.getLive().list
			})
		});

		if (this._beforeActionHook) {
			await this._beforeActionHook(runtimeCtx);
		}

		// Execute Action Hook
		await hook(Object.freeze({
			options: resolved.actionOptions,
			args: resolved.args,
			...runtimeCtx
		}));

		if (this._afterActionHook) {
			await this._afterActionHook(runtimeCtx);
		}
	}

	// -----------------------------------------------------
	// MODULE HOOKS
	// -----------------------------------------------------

	/**
	 * Reserved for future builtin module hooks.
	 */
	private _registerBuiltinModuleHook<
		M extends BuiltinModuleWithOptionsKey<TModules>
	>(
		module: M,
		hook: ModuleHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp,
			BuiltinModuleFlags<TModules, M>
		>
	) {
		this._builtinModuleHooks[module] = hook;
	}

	/**
	 * Register custom module hook.
	 */
	public registerCustomModuleHook<
		M extends CustomModuleWithOptionsKey<TModules>
	>(
		module: M,
		hook: ModuleHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp,
			CustomModuleFlags<TModules, M>
		>
	) {
		this._customModuleHooks[module] = hook;
	}

	/**
	 * Retrieve module hook for a resolved module name.
	 *
	 * Builtin hooks take precedence over custom ones when both registries
	 * expose the same module key.
	 */
	public getModuleHook(
		module: string
	): ModuleHook<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	> | undefined {

		const builtin = this._builtinModuleHooks as Partial<
			Record<string, ModuleHook<
				TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
				Record<string, ParsedOptionValue>
			>>
		>;

		const custom = this._customModuleHooks as Partial<
			Record<string, ModuleHook<
				TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp,
				Record<string, ParsedOptionValue>
			>>
		>;

		return (
			builtin[module] ??
			custom[module]
		);
	}

	/**
	 * Execute module hook if defined.
	 *
	 * Module hooks run after runtime resolution and before the final action runner.
	 */
	private async _executeModuleHook(runtime: RuntimeModuleDraft) {
		const hook = this.getModuleHook(runtime.moduleName);

		if (!hook) return;

		await this._ctx.events.emit('modulesHooking');

		await hook({
			runtime: this._ctx.services.runtime.moduleContext(this._ctx),
			tools: this._ctx.services.tools.moduleContext(this._ctx),
			snapshot: this._ctx.services.snapshot.snapshotContext(this._ctx),
			options: runtime.moduleOptions
		});
	}

	/**
	 * Register before action hook.
	 */
	public registerBeforeActionHook(
		hook: RuntimeHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): void {
		this._beforeActionHook = hook;
	}

	/**
	 * Register after action hook.
	 */
	public registerAfterActionHook(
		hook: RuntimeHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp
		>
	): void {
		this._afterActionHook = hook;
	}
	// -----------------------------------------------------
	// ACTION HOOKS
	// -----------------------------------------------------

	/**
	 * Register builtin action hook owned by the core.
	 *
	 * These hooks are wired during `init()` and back the core builtin modules
	 * such as `help` and `version`.
	 */
	private _registerBuiltinActionHook<
		M extends BuiltinModuleKey,
		A extends keyof BuiltinActions<M>
	>(
		module: M,
		action: A,
		hook: ActionHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp,
			BuiltinActionFlags<M, A>
		>
	) {
		this._builtinActionHooks[module] ??= {};
		this._builtinActionHooks[module][action] = hook;
	}

	/**
	 * Register custom action hook.
	 *
	 * Custom hooks provide the final userland execution entrypoint selected by
	 * the runtime module/action resolution pipeline.
	 */
	public registerCustomActionHook<
		M extends CustomModuleKey<TModules>,
		A extends keyof CustomActions<TModules, M>
	>(
		module: M,
		action: A,
		hook: ActionHook<
			TEvents,
			TChannels,
			TStages,
			TGlobals,
			TModules,
			TTexts,
			TApp,
			CustomActionFlags<TModules, M, A>
		>
	) {
		this._customActionHooks[module] ??= {};
		this._customActionHooks[module][action] = hook;
	}

	/**
	 * Retrieve action hook for a module/action pair.
	 *
	 * Builtin hooks take precedence over custom ones when both registries
	 * expose the same module/action tuple.
	 */
	public getActionHook(
		module: string,
		action: string
	): RuntimeActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> | undefined {

		const builtin = this._builtinActionHooks as Partial<
			Record<string, Record<string, RuntimeActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>>>
		>;

		const custom = this._customActionHooks as Partial<
			Record<string, Record<string, RuntimeActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>>>
		>;

		return (
			builtin[module]?.[action] ??
			custom[module]?.[action]
		);
	}
}
