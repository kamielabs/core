import type {
	BuiltinModules,
	FinalModules
} from "@data";

import type {
	ActionFlag,
	CLIFlagWithPreset,
	GlobalOption,
	ModuleFlag,
	ParsedOptionValue
} from "@types";

// -----------------------------------------------------
// MODULE GLOBAL ENTRY POINTS
// -----------------------------------------------------

/**
 * Global option associated with a module default action.
 *
 * The option is disabled by default and exposes a single
 * CLI flag with a fixed activation value of true.
 *
 * The CLI flag is mandatory and no environment variable is
 * allowed: a module global exists only to select a module
 * from a global flag on the command line. Binding it to an
 * environment variable would let the process environment
 * silently redirect execution to that module.
 *
 * Short flag names are supported, but additional aliases
 * and user-provided flag values are forbidden.
 *
 * The intended declarative convention is for the canonical
 * long flag name to match the module name.
 *
 * This correspondence is not currently enforced by the
 * module dictionary contract or builder validation.
 *
 * @template ModuleName - Expected canonical long flag name.
 */
export type ModuleGlobalOption<
	ModuleName extends string = string
> = Omit<GlobalOption<never, false>, "cli" | "env"> & {
	env?: never;
	cli: Omit<
		CLIFlagWithPreset<ModuleName, true>,
		"aliases"
	> & {
		aliases?: never;
	};
};

// -----------------------------------------------------
// ACTION DECLARATIONS
// -----------------------------------------------------

/**
 * Action declaration capabilities.
 *
 * These composition types explicitly define which
 * properties are supported or forbidden by each
 * action declaration shape.
 */
type ActionWithOptions = {
	options?: Record<string, ActionFlag>;
};

type ActionWithoutOptions = {
	options?: never;
};

type ActionWithAliases = {
	aliases?: string[];
};

type ActionWithoutAliases = {
	aliases?: never;
};

type ActionWithGlobal<
	ModuleName extends string = string
> = {
	global: ModuleGlobalOption<ModuleName>;
};

type ActionWithoutGlobal = {
	global?: never;
};

/**
 * Common declarative metadata shared by all action shapes.
 *
 * Action declarations describe CLI structure and presentation.
 * Executable behavior is registered separately through hooks.
 */
export type ActionBase = {
	/** Human-readable action description. */
	description?: string;

	/** Argument usage hints displayed by Help renderers. */
	argsHint?: string[];
};

/**
 * Implicit action of a single-action CLI application.
 *
 * Does not expose action-level flags, aliases or a
 * dedicated global module entry point.
 */
export type SingleAction = ActionBase
	& ActionWithoutAliases
	& ActionWithoutOptions
	& ActionWithoutGlobal;

/**
 * Default action selected implicitly when its owning
 * module is selected.
 *
 * Supports action-level flags, but does not expose
 * action aliases or a global module entry point.
 */
export type DefaultAction = ActionBase
	& ActionWithoutAliases
	& ActionWithOptions
	& ActionWithoutGlobal;

/**
 * Default action exposing a declarative global entry point.
 *
 * Supports action-level flags and requires a dedicated
 * global option declaration.
 *
 * The global option is collected by GlobalsBuilder and
 * resolved through the standard global resolution pipeline.
 */
export type DefaultGlobalAction<
	ModuleName extends string = string
> = ActionBase
	& ActionWithoutAliases
	& ActionWithOptions
	& ActionWithGlobal<ModuleName>;

/**
 * Named action belonging to an explicitly selected module.
 *
 * Supports action-level flags and aliases, but cannot
 * declare a global module entry point.
 */
export type ModuleAction = ActionBase
	& ActionWithAliases
	& ActionWithOptions
	& ActionWithoutGlobal;

/**
 * Union of supported action declaration shapes.
 *
 * Used by internal registries and consumers operating
 * independently of a specific action declaration form.
 */
export type ActionInfos =
	| SingleAction
	| DefaultAction
	| DefaultGlobalAction
	| ModuleAction;

// -----------------------------------------------------
// MODULE DECLARATIONS
// -----------------------------------------------------

/**
 * Common declarative metadata shared by all module shapes.
 */
type ModuleBase = {
	description?: string;
};

/**
 * Module declaration capabilities.
 *
 * These composition types describe supported properties
 * and prevent incompatible module configurations.
 */
type ModuleWithGroup = {
	group?: string;
};

type ModuleWithAliases = {
	aliases?: string[];
};

type ModuleWithOptions = {
	options?: Record<string, ModuleFlag>;
};

type ModuleWithActions = {
	actions?: Record<string, ModuleAction>;
};

type ModuleWithSingleAction = {
	singleAction?: Record<"__singleAction__", SingleAction>;
};

type ModuleWithDefaultAction = {
	defaultAction?: Record<"__defaultAction__", DefaultAction>;
};

type ModuleWithDefaultGlobalAction<
	ModuleName extends string = string
> = {
	defaultAction?: Record<
		"__defaultAction__",
		DefaultGlobalAction<ModuleName>
	>;
};

type ModuleWithoutGroup = {
	group?: never;
};

type ModuleWithoutAliases = {
	aliases?: never;
};

type ModuleWithoutOptions = {
	options?: never;
};

type ModuleWithoutActions = {
	actions?: never;
};

type ModuleWithoutSingleAction = {
	singleAction?: never;
};

type ModuleWithoutDefaultAction = {
	defaultAction?: never;
};

type ModuleWithSubModules<TSubModules> = {
	modules: Record<string, TSubModules>;
};

type ModuleWithoutSubModules = {
	modules?: never;
};

/**
 * Module declaration for the implicit execution entry point
 * of a single-action CLI application.
 *
 * May declare an action through the reserved
 * "__singleAction__" entry.
 *
 * Does not support module aliases, grouping, module-level
 * flags or alternative action containers.
 *
 * When selected, execution does not require an explicit
 * module or action keyword.
 */
export type SingleActionModule = ModuleBase
	& ModuleWithoutAliases
	& ModuleWithoutGroup
	& ModuleWithoutOptions
	& ModuleWithSingleAction
	& ModuleWithoutDefaultAction
	& ModuleWithoutActions
	& ModuleWithoutSubModules;

/**
 * Module declaration supporting an implicit default action.
 *
 * May declare an action through the reserved
 * "__defaultAction__" entry.
 *
 * Supports module aliases and grouping.
 * Module-level flags and alternative action containers
 * are forbidden.
 *
 * The default action is selected implicitly when
 * the module is selected.
 */
export type DefaultActionModule = ModuleBase
	& ModuleWithAliases
	& ModuleWithGroup
	& ModuleWithoutOptions
	& ModuleWithoutSingleAction
	& ModuleWithDefaultAction
	& ModuleWithoutActions
	& ModuleWithoutSubModules;

/**
 * Module declaration supporting a default action
 * with a declarative global entry point.
 *
 * When its default action is declared, that action
 * exposes a required global option.
 *
 * Global module options are collected into reserved
 * global groups:
 *
 * - "core" for builtin modules.
 * - "actions" for custom modules.
 *
 * Supports grouping, but does not allow module aliases,
 * module-level flags or alternative action containers.
 *
 * Can be selected through its resolved global option,
 * or by its canonical module name in modular applications.
 */
export type DefaultGlobalActionModule<
	ModuleName extends string = string
> = ModuleBase
	& ModuleWithoutAliases
	& ModuleWithGroup
	& ModuleWithoutOptions
	& ModuleWithoutSingleAction
	& ModuleWithDefaultGlobalAction<ModuleName>
	& ModuleWithoutActions
	& ModuleWithoutSubModules;

/**
 * Module declaration supporting explicitly named actions.
 *
 * Supports module aliases, grouping, module-level flags
 * and named action declarations.
 *
 * Named actions may expose their own flags and aliases.
 * Single-action and default-action containers are forbidden.
 *
 * Runtime execution requires explicit action selection
 * when this module form is selected.
 */
export type ActionsModule = ModuleBase
	& ModuleWithAliases
	& ModuleWithGroup
	& ModuleWithOptions
	& ModuleWithoutSingleAction
	& ModuleWithoutDefaultAction
	& ModuleWithActions
	& ModuleWithoutSubModules;

// -----------------------------------------------------
// SUB-MODULE DECLARATIONS
// -----------------------------------------------------

/**
 * Module declaration grouping sub-modules (container).
 *
 * A container only routes to its sub-modules: it declares
 * no flags, no action container and no global entry point.
 * Hooks are registered on leaf modules only, through their
 * dotted path (e.g. "workspaces.exclusions").
 *
 * Supports module aliases and grouping, like any module.
 *
 * @template TSubModules - Accepted sub-module shapes.
 */
type ContainerModuleOf<TSubModules> = ModuleBase
	& ModuleWithAliases
	& ModuleWithGroup
	& ModuleWithoutOptions
	& ModuleWithoutSingleAction
	& ModuleWithoutDefaultAction
	& ModuleWithoutActions
	& ModuleWithSubModules<TSubModules>;

/**
 * Leaf module accepted below a container.
 *
 * Same shapes as top-level leaf modules, except:
 * - no global entry point: a global entry point is a global
 *   flag selecting a top-level module (DefaultGlobalActionModule
 *   stays top-level only);
 * - no single action.
 */
export type SubModuleLeaf =
	| DefaultActionModule
	| ActionsModule;

/**
 * Container declared at the second level.
 *
 * Its sub-modules are third-level modules, which can only
 * be leaves: module nesting is limited to three levels
 * (e.g. "a.b.c").
 */
export type NestedContainerModule = ContainerModuleOf<SubModuleLeaf>;

/**
 * Container declared at the top level.
 *
 * Its sub-modules are leaves or second-level containers.
 */
export type ContainerModule = ContainerModuleOf<
	| SubModuleLeaf
	| NestedContainerModule
>;

/**
 * Union of supported module declaration shapes,
 * containers (sub-modules) included.
 *
 * Action containers remain optional by design.
 * Composition constraints prevent incompatible containers
 * and capabilities from being declared together.
 */
export type ModuleInfos =
	| SingleActionModule
	| DefaultActionModule
	| DefaultGlobalActionModule
	| ActionsModule
	| ContainerModule
	| NestedContainerModule;

// -----------------------------------------------------
// MODULE AND ACTION INDEXES
// -----------------------------------------------------

/**
 * Module lookup index.
 *
 * Provides access to module declarations by canonical path
 * and resolves module aliases to their canonical paths.
 *
 * Keys are dotted module paths: "config" for a top-level
 * module, "workspaces.exclusions" for a sub-module. Containers
 * are indexed too, so the parser can walk the tree one keyword
 * at a time.
 *
 * Alias keys are scoped by the canonical path of the parent
 * container: alias "ex" of "workspaces.exclusions" is indexed
 * as "workspaces.ex" → "workspaces.exclusions". Top-level
 * aliases stay unprefixed.
 */
export interface ModuleIndex {
	/** Module declarations indexed by canonical name. */
	byName: {
		[Module: string]: ModuleInfos;
	};

	/** Module aliases mapped to canonical module names. */
	byAlias: {
		[Alias: string]: string;
	};
}

/**
 * Action lookup index organized by owning module.
 *
 * Action names and aliases are resolved within
 * their corresponding module scope.
 */
export interface ActionIndex {
	byModule: {
		[Module: string]: {
			/** Action declarations indexed by canonical name. */
			byName: {
				[Action: string]: ActionInfos;
			};

			/** Action aliases mapped to canonical action names. */
			byAlias: {
				[AliasName: string]: string;
			};
		};
	};
}

/**
 * Lookup entry identifying a module-level flag declaration.
 *
 * References the owning module and the logical option name
 * used in its declaration dictionary.
 */
export interface ModuleFlagIndexEntry {
	scope: "module";
	module: string;
	optionName: string;
}

/**
 * Lookup entry identifying an action-level flag declaration.
 *
 * References the owning module, action and logical option
 * name used in the action declaration dictionary.
 */
export interface ActionFlagIndexEntry {
	scope: "action";
	module: string;
	action: string;
	optionName: string;
}

/**
 * Module-level flag indexes organized by canonical module name.
 *
 * Each local index maps CLI flag spellings, including
 * supported aliases, to their owning option declaration.
 */
export interface ModuleFlagIndexEntries {
	[Module: string]: {
		byKey: {
			[Flag: string]: ModuleFlagIndexEntry;
		};
	};
}

/**
 * Action-level flag indexes organized by canonical
 * module and action names.
 *
 * Each local index maps CLI flag spellings, including
 * supported aliases, to their owning option declaration.
 */
export interface ActionFlagIndexEntries {
	[Module: string]: {
		[Action: string]: {
			byKey: {
				[Flag: string]: ActionFlagIndexEntry;
			};
		};
	};
}

/**
 * Combined module-level and action-level flag indexes.
 *
 * Both scopes remain independent throughout declaration
 * indexing and parser flag index construction.
 */
export interface ModulesFlagIndex {
	module: ModuleFlagIndexEntries;
	action: ActionFlagIndexEntries;
}

// -----------------------------------------------------
// MODULE DICTIONARIES AND DECLARATIVE REGISTRY
// -----------------------------------------------------

/**
 * Declaration shape identifying a single-action application
 * through its reserved "__defaultModule__" entry.
 *
 * Additional module coexistence constraints are validated
 * by ModulesManager.
 */
export type CoreSingleModulesShape = {
	__defaultModule__: SingleActionModule;
};

/**
 * Dictionary of modules supported by modular applications.
 *
 * Each module may expose named actions, a default action,
 * a default action with a global entry point, or group
 * sub-modules (container, up to three levels).
 */
export type CoreMultiModulesShape = {
	[Name: string]:
	| DefaultActionModule
	| DefaultGlobalActionModule
	| ActionsModule
	| ContainerModule;
};

/**
 * Supported module dictionary declaration shapes.
 *
 * Single-action applications may coexist with modules
 * exposing declarative global entry points.
 *
 * ModulesManager validates coexistence and action
 * container conflicts during initialization.
 */
export type CoreModulesShape =
	| CoreSingleModulesShape
	| CoreMultiModulesShape;

/**
 * Final declarative module registry owned by ModulesManager.
 *
 * Contains the merged builtin and custom module declarations
 * together with their module, action and flag lookup indexes.
 *
 * The registry is finalized after declaration validation
 * and index construction.
 */
export interface CoreModulesShapeDecl<
	TModules extends CoreModulesShape
> {
	/** Final builtin and custom module declarations. */
	modules: FinalModules<TModules>;

	/** Module name and alias lookup index. */
	moduleIndex: ModuleIndex;

	/** Action name and alias lookup index. */
	actionIndex: ActionIndex;

	/** Module-level and action-level flag indexes. */
	flagIndex: ModulesFlagIndex;
}

// -----------------------------------------------------
// RUNTIME MODULE STATE
// -----------------------------------------------------

/**
 * Mutable module and action state during module resolution
 * and developer module hook execution.
 *
 * This draft is finalized before action-level execution.
 */
export interface RuntimeModuleDraft {
	/** Resolved module name. */
	moduleName: string;

	/** Resolved module-level option values. */
	moduleOptions: Record<string, ParsedOptionValue>;

	/** Resolved action name. */
	actionName: string;

	/** Resolved action-level option values. */
	actionOptions: Record<string, ParsedOptionValue>;

	/** Positional arguments associated with the execution. */
	args: string[];
}

/**
 * Immutable module and action facts finalized after
 * module resolution and developer module hook execution.
 *
 * Module and action names, option dictionaries and
 * positional arguments remain immutable throughout
 * subsequent runtime phases.
 */
export interface RuntimeModuleFacts {
	readonly moduleName: string;
	readonly moduleOptions: Readonly<Record<string, ParsedOptionValue>>;

	readonly actionName: string;
	readonly actionOptions: Readonly<Record<string, ParsedOptionValue>>;

	readonly args: readonly string[];
}

// -----------------------------------------------------
// MODULE KEY PROJECTIONS
// -----------------------------------------------------

/**
 * Canonical keys of builtin module declarations.
 *
 * Independent of custom module declarations.
 */
export type BuiltinModuleKey = keyof BuiltinModules;

/**
 * Dotted paths of the leaf modules of a module dictionary.
 *
 * - A leaf module (actions or default action) gives its key,
 *   prefixed by the path of its containers: "config",
 *   "workspaces.exclusions", "a.b.c".
 * - A container gives no path of its own: it has no hook.
 *
 * Terminates without a depth counter: declarations are
 * bounded to three levels by the module shapes themselves.
 *
 * @template TModules - Module dictionary (or sub-module record).
 * @template Prefix - Path of the enclosing containers, dot included.
 */
type LeafModulePaths<
	TModules,
	Prefix extends string = ""
> = {
	[K in keyof TModules & string]:
	TModules[K] extends { modules: infer TSubModules }
	? LeafModulePaths<TSubModules, `${Prefix}${K}.`>
	: `${Prefix}${K}`
}[keyof TModules & string];

/**
 * Module declaration found at a dotted path.
 *
 * Each path segment selects a module, and every segment but
 * the last one must be a container. Unknown paths give never.
 *
 * @template TModules - Module dictionary (or sub-module record).
 * @template Path - Dotted module path.
 */
type ModuleAtPath<
	TModules,
	Path extends string
> =
	Path extends keyof TModules
	? TModules[Path]
	: Path extends `${infer Head}.${infer Rest}`
	? Head extends keyof TModules
	? TModules[Head] extends { modules: infer TSubModules }
	? ModuleAtPath<TSubModules, Rest>
	: never
	: never
	: never;

/**
 * Hook keys of the supplied custom module declarations:
 * the dotted paths of their leaf modules.
 *
 * Without sub-modules, these are the top-level module keys,
 * as before. Containers are excluded (no hook on a container).
 *
 * Reserved builtin module names are protected by
 * ModulesBuilder during declaration construction.
 */
export type CustomModuleKey<
	TModules extends CoreModulesShape
> = LeafModulePaths<TModules>;

/**
 * Custom module declaration selected by a hook key
 * (dotted leaf path).
 */
export type CustomModuleAt<
	TModules extends CoreModulesShape,
	M extends CustomModuleKey<TModules>
> = ModuleAtPath<TModules, M>;

// -----------------------------------------------------
// MODULE OPTION PROJECTIONS
// -----------------------------------------------------

/**
 * Project the keys of modules explicitly declaring
 * an options property in the final module dictionary.
 */
type ModulesWithOptions<
	TModules extends CoreModulesShape
> = {
	[M in keyof FinalModules<TModules>]:
	FinalModules<TModules>[M] extends { options: unknown }
	? M
	: never
}[keyof FinalModules<TModules>];

/**
 * Builtin module keys supporting module-level option hooks.
 */
export type BuiltinModuleWithOptionsKey<
	TModules extends CoreModulesShape
> = Extract<
	BuiltinModuleKey,
	ModulesWithOptions<TModules>
>;

/**
 * Custom module keys (dotted leaf paths) supporting
 * module-level option hooks.
 */
export type CustomModuleWithOptionsKey<
	TModules extends CoreModulesShape
> = {
	[M in CustomModuleKey<TModules>]:
	CustomModuleAt<TModules, M> extends { options: unknown }
	? M
	: never
}[CustomModuleKey<TModules>];

/**
 * Project module-level flag declarations into their
 * corresponding runtime option types.
 *
 * Runtime option keys use canonical long flag names
 * rather than declaration dictionary keys.
 *
 * Explicitly declared __type properties provide
 * specialized option types. Otherwise, ParsedOptionValue
 * is used.
 */
type ExtractModuleFlags<T> =
	T extends { options: infer OPT }
	? {
		[K in keyof OPT as
		OPT[K] extends { long: infer L extends string }
		? L
		: never
		]:
		OPT[K] extends { __type: infer U }
		? U
		: ParsedOptionValue
	}
	: {};

/**
 * Project the module-level options of a builtin module.
 *
 * Consumed by builtin module hook contracts.
 */
export type BuiltinModuleFlags<
	TModules extends CoreModulesShape,
	M extends BuiltinModuleWithOptionsKey<TModules>
> = ExtractModuleFlags<FinalModules<TModules>[M]>;

/**
 * Project the module-level options of a custom module
 * selected by its dotted leaf path.
 *
 * Preserves the option types inferred from the
 * original custom declaration.
 */
export type CustomModuleFlags<
	TModules extends CoreModulesShape,
	M extends CustomModuleWithOptionsKey<TModules>
> = ExtractModuleFlags<CustomModuleAt<TModules, M>>;

// -----------------------------------------------------
// ACTION CONTAINER PROJECTIONS
// -----------------------------------------------------

/**
 * Extract an explicitly declared action container
 * from a module declaration.
 *
 * Supports named actions, default actions and
 * single actions.
 *
 * Default actions with global entry points use the
 * same defaultAction container as ordinary default actions.
 *
 * Modules without an explicit action container
 * produce never.
 */
type ExtractActionsContainer<T> =
	T extends { actions: infer ACT }
	? ACT
	: T extends { defaultAction: infer DEF }
	? DEF
	: T extends { singleAction: infer SINGLE }
	? SINGLE
	: never;

/**
 * Project the action declarations of a builtin module.
 *
 * Independent of custom module declarations.
 */
export type BuiltinActions<
	M extends BuiltinModuleKey
> = ExtractActionsContainer<BuiltinModules[M]>;

/**
 * Project the action declarations of a custom module
 * selected by its dotted leaf path.
 *
 * Preserves action keys and declaration types inferred
 * from the original custom module dictionary.
 */
export type CustomActions<
	TModules extends CoreModulesShape,
	M extends CustomModuleKey<TModules>
> = ExtractActionsContainer<CustomModuleAt<TModules, M>>;

// -----------------------------------------------------
// ACTION OPTION PROJECTIONS
// -----------------------------------------------------

/**
 * Project action-level flag declarations into their
 * corresponding runtime option types.
 *
 * Runtime option keys use canonical long flag names
 * rather than declaration dictionary keys.
 *
 * Explicitly declared __type properties provide
 * specialized option types. Otherwise, ParsedOptionValue
 * is used.
 *
 * This projection remains independent of module-level
 * flag projections to preserve scope-specific contracts.
 */
type ExtractActionFlags<T> =
	T extends { options: infer OPT }
	? {
		[K in keyof OPT as
		OPT[K] extends { long: infer L extends string }
		? L
		: never
		]:
		OPT[K] extends { __type: infer U }
		? U
		: ParsedOptionValue
	}
	: {};

/**
 * Project the action-level options of a builtin action.
 *
 * Derived exclusively from builtin module declarations.
 * Consumed by builtin action hook contracts.
 */
export type BuiltinActionFlags<
	M extends BuiltinModuleKey,
	A extends keyof BuiltinActions<M>
> = ExtractActionFlags<BuiltinActions<M>[A]>;

/**
 * Project the action-level options of a custom action.
 *
 * Preserves option types inferred from the selected
 * custom module and action declarations.
 *
 * Consumed by custom action hook contracts.
 */
export type CustomActionFlags<
	TModules extends CoreModulesShape,
	M extends CustomModuleKey<TModules>,
	A extends keyof CustomActions<TModules, M>
> = ExtractActionFlags<CustomActions<TModules, M>[A]>;

// -----------------------------------------------------
// USAGE ROUTING
// -----------------------------------------------------

/**
 * Usage rendering destinations associated with
 * parser diagnostics.
 *
 * Used to determine the appropriate Usage information
 * based on the reported parsing issues.
 */
export type UsageRoute =
	| "fullUsage"
	| "allGlobalOptionsUsage"
	| "allModulesUsage"
	| "moduleUsage"
	| "flagUsage"
	| "actionUsage";
