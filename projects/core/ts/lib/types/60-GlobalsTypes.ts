import { FinalGlobals } from "@data";
import {
	GlobalOption,
	OptionDefault,
	ParsedOptionValue,
	FlagIndex,
	WidenLiteral,
	CoreModulesShape,
	ModuleGlobalOption
} from "@types";

// -----------------------------------------------------
// GLOBAL DECLARATIONS
// -----------------------------------------------------

/**
 * Declarative group of developer global options.
 *
 * Each option is associated with a mandatory environment
 * variable and may expose one or more CLI flags.
 */
export type CustomGlobalsGroupShape = Record<
	string,
	GlobalOption<string, OptionDefault>
>;

/**
 * Dictionary of developer global option groups accepted
 * by CLI.init().
 *
 * Every developer global keeps a mandatory environment variable.
 */
export type CustomGlobalsShape = Record<string, CustomGlobalsGroupShape>;

/**
 * Declarative group of final global options.
 *
 * Contains developer globals (environment variable required)
 * and module globals collected from module default actions
 * (environment variable forbidden, CLI flag required).
 */
export type GlobalsShape = Record<
	string,
	GlobalOption<string, OptionDefault> | ModuleGlobalOption
>;

/**
 * Dictionary of final declarative global option groups.
 *
 * Group names define the namespaces used by resolved
 * runtime global values. Includes the reserved "core"
 * and "actions" groups holding module globals.
 */
export type CoreGlobalsShape = Record<string, GlobalsShape>;

// -----------------------------------------------------
// ENVIRONMENT INDEX
// -----------------------------------------------------

/**
 * Environment variable binding within a global option group.
 *
 * Identifies the owning group and its associated logical option.
 * Module globals have no environment variable and are never indexed.
 */
export interface EnvIndexEntry {
	/** Canonical environment variable name. */
	env: string;

	/** Logical name of the associated global option. */
	optionName: string;

	/** Group owning the global option. */
	groupName: string;
}

/**
 * Global option declarations indexed by environment variable name.
 *
 * Used for environment binding validation, stage collision
 * detection and declarative introspection.
 */
export interface EnvIndex {
	byEnv: Record<string, EnvIndexEntry>;
}

// -----------------------------------------------------
// DECLARATIVE GLOBALS REGISTRY
// -----------------------------------------------------

/**
 * Final declarative globals registry owned by GlobalsManager.
 *
 * Contains the merged builtin and custom global groups,
 * together with their CLI flag and environment lookup indexes.
 *
 * The registry is frozen after index construction
 * and declaration validation.
 */
export interface CoreGlobalsDecl<
	TGlobals extends CoreGlobalsShape
> {
	/** Final builtin and custom global declarations. */
	options: FinalGlobals<TGlobals>;

	/** CLI flag lookup index. */
	flagIndex: FlagIndex;

	/** Environment variable lookup index. */
	envIndex: EnvIndex;
}

// -----------------------------------------------------
// RUNTIME GLOBALS STATE
// -----------------------------------------------------

/**
 * Mutable global options during globals resolution
 * and developer hook execution.
 *
 * Values are organized by their declared group
 * and logical option names.
 */
export type RuntimeGlobalsDraft = {
	[Group in string]: {
		[Key in string]: ParsedOptionValue;
	};
};

/**
 * Immutable global options finalized after globals resolution.
 *
 * Both group references and individual option values
 * remain immutable throughout subsequent runtime phases.
 */
export type RuntimeGlobalsFacts = {
	readonly [Group in string]: {
		readonly [Key in string]: ParsedOptionValue;
	};
};

// -----------------------------------------------------
// GLOBAL OPTION PROJECTIONS
// -----------------------------------------------------

/**
 * CLI flags declared by a global option, as a union.
 */
type GlobalOptionFlags<TOption> =
	TOption extends { cli: infer C }
	? C extends readonly unknown[] ? C[number] : C
	: never;

/**
 * Preset values produced by CLI flags.
 */
type FlagPresetValues<TFlag> =
	TFlag extends { value: infer V } ? V : never;

/**
 * CLI flags requiring a user-provided value.
 */
type FlagsWithValue<TFlag> =
	TFlag extends { valueHint: string } ? TFlag : never;

/**
 * Values accepted by `choices` of value flags.
 */
type FlagChoices<TFlag> =
	TFlag extends { choices: readonly (infer V)[] } ? V : never;

/**
 * Resolved runtime type of one global option.
 *
 * Mirrors the accepted value set enforced by GlobalsManager:
 * - no CLI flag: widened `default` type (open);
 * - preset flags only: `default` | preset values (closed);
 * - value flags all declaring `choices`: `default` | preset values | choices (closed);
 * - otherwise: widened `default` type (open).
 */
type GlobalOptionValue<TOption> =
	TOption extends { default: infer D }
	? [GlobalOptionFlags<TOption>] extends [never]
		? WidenLiteral<D>
		: [FlagsWithValue<GlobalOptionFlags<TOption>>] extends [never]
			? D | FlagPresetValues<GlobalOptionFlags<TOption>>
			: [Exclude<FlagsWithValue<GlobalOptionFlags<TOption>>, { choices: readonly unknown[] }>] extends [never]
				? D
				| FlagPresetValues<GlobalOptionFlags<TOption>>
				| FlagChoices<FlagsWithValue<GlobalOptionFlags<TOption>>>
				: WidenLiteral<D>
	: ParsedOptionValue;

/**
 * Project a declarative global option group
 * into its resolved runtime value types.
 *
 * Option keys and existing declaration property modifiers
 * are preserved. Values follow the accepted value set of
 * each option (see GlobalOptionValue).
 */
type ExtractGlobalsGroupValues<TGroup> = {
	[K in keyof TGroup]: GlobalOptionValue<TGroup[K]>;
};

/**
 * Project final global declarations into resolved runtime values.
 *
 * Preserves group and option keys while widening declared
 * default values to their runtime primitive types.
 *
 * Includes both builtin and custom global groups.
 * Used to provide typed global options during hook execution.
 */
export type ExtractGlobals<
	TGlobals extends CoreGlobalsShape
> = {
		[G in keyof FinalGlobals<TGlobals>]:
		ExtractGlobalsGroupValues<FinalGlobals<TGlobals>[G]>;
	};

// -----------------------------------------------------
// MODULE GLOBAL DECLARATION PROJECTIONS
// -----------------------------------------------------

/**
 * Extract the global option explicitly declared
 * by a module's default action.
 */
type ExtractModuleGlobal<TModule> =
	TModule extends {
		readonly defaultAction: {
			readonly __defaultAction__: {
				readonly global: infer TGlobal extends ModuleGlobalOption;
			};
		};
	}
	? TGlobal
	: never;

/**
 * Project module global declarations into a global option group.
 *
 * Canonical module names become global option names.
 * Modules without an explicit global declaration are excluded.
 *
 * Original declaration types are preserved.
 */
export type ExtractModuleGlobals<
	TModules extends CoreModulesShape
> = {
		[M in keyof TModules as
		M extends string
		? ExtractModuleGlobal<TModules[M]> extends never
		? never
		: M
		: never
		]: ExtractModuleGlobal<TModules[M]>;
	};

/**
 * Extend custom global declarations with the reserved group
 * containing global options declared by custom modules.
 */
export type CustomGlobalsWithModuleActions<
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape
> = TGlobals & {
	actions: ExtractModuleGlobals<TModules>;
};

// -----------------------------------------------------
// VALUE CHECKS
// -----------------------------------------------------

/**
 * Result of checking a raw global value (cast, then closed set).
 *
 * Failures carry the event values of the matching Core event:
 * `type` for a cast failure, `value` for a value outside the
 * closed set. The caller decides whether the failure is terminal
 * (environment, CLI) or a warning (stage file).
 */
export type GlobalValueCheck =
	| { ok: true; value: ParsedOptionValue }
	| {
		ok: false;
		reason: "type";
		values: { expected: string; value: string; option: string; source: string };
	}
	| {
		ok: false;
		reason: "value";
		values: { value: string; option: string; source: string; allowed: string };
	};
