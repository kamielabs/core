/**
 * Primitive value domain supported by Core options and flags.
 */
export type ParsedOptionValue = string | boolean | number | undefined;

/**
 * Value domain accepted for option defaults (globals and stages),
 * global presets and choices.
 *
 * An option always resolves to a castable value: `undefined`
 * is not allowed.
 */
export type OptionDefault = Exclude<ParsedOptionValue, undefined>;

/**
 * Widen a declaration literal to its runtime primitive type.
 *
 * String, number and boolean literals are widened.
 * Other types are preserved unchanged.
 */
export type WidenLiteral<T> =
	T extends string ? string :
	T extends number ? number :
	T extends boolean ? boolean :
	T;

/**
 * Generic engine execution state.
 */
export type EngineState = "idle" | "running" | "done" | "failed";

/**
 * Base declarative option shared by stages and globals.
 *
 * - `env`: associated environment variable.
 * - `default`: declared fallback value.
 * - `description`: optional translatable description.
 */
export interface Option<
	Env extends string,
	Default extends OptionDefault
> {
	env: Env;
	default: Default;
	description?: string;
}

/**
 * Common declarative metadata shared by all CLI flags.
 *
 * - `long`: canonical long flag name.
 * - `short`: optional short alias.
 * - `aliases`: additional accepted flag names.
 * - `description`: optional translatable description.
 */
type BaseCLIFlag<Long extends string = string> = {
	long: Long;
	short?: string;
	aliases?: string[];
	description?: string;
};

/**
 * Input flag: CLI flag variant that requires a user-provided value.
 *
 * `valueHint` is descriptive only and documents the expected input shape.
 */
export type CLIFlagWithInput<Long extends string = string> =
	BaseCLIFlag<Long> & {
		valueHint: string;
		value?: never;
	};

/**
 * Preset flag: CLI flag variant that resolves to a fixed preset value.
 *
 * This form is typically used for boolean-like toggles or hardcoded shortcuts.
 */
export type CLIFlagWithPreset<
	Long extends string = string,
	T = ParsedOptionValue
> = BaseCLIFlag<Long> & {
	valueHint?: never;
	value: T;
};

/**
 * Declarative CLI flag union supported by the parser.
 *
 * A flag can either:
 * - require a user value (input flag)
 * - inject a preset runtime value (preset flag)
 */
export type CLIFlag<
	Long extends string = string,
	T = ParsedOptionValue
> =
	| CLIFlagWithInput<Long>
	| CLIFlagWithPreset<Long, T>;

/**
 * Global input flag: CLI flag requiring a user-provided value.
 *
 * `choices` closes the set of accepted user values. Without it,
 * any value castable to the type of the option default is accepted.
 */
export type GlobalCLIFlagWithInput<Long extends string = string> =
	CLIFlagWithInput<Long> & {
		choices?: readonly OptionDefault[];
	};

/**
 * Global preset flag: CLI flag resolving to a fixed preset value.
 *
 * `choices` is forbidden: the preset value is already the only
 * value this flag can produce.
 */
export type GlobalCLIFlagWithPreset<
	Long extends string = string,
	T = ParsedOptionValue
> = CLIFlagWithPreset<Long, T> & {
	choices?: never;
};

/**
 * Declarative CLI flag union accepted by global options.
 */
export type GlobalCLIFlag<
	Long extends string = string,
	T = ParsedOptionValue
> =
	| GlobalCLIFlagWithInput<Long>
	| GlobalCLIFlagWithPreset<Long, T>;

/**
 * Global option shape.
 *
 * Global options extend base options with optional CLI bindings.
 *
 * Accepted values:
 * - no CLI flag: any value castable to the type of `default` (open);
 * - preset flags only: `default` and the preset `value`s (closed);
 * - with input flags: closed only when every input flag declares
 *   `choices`, then `default`, preset `value`s and `choices` are
 *   accepted; otherwise open.
 *
 * Environment, stage file and CLI inputs are all checked against
 * a closed set, and `default` must belong to it.
 *
 * `default` must be a string, number or boolean. `choices` and
 * preset `value`s must have the same type as `default`.
 */
export interface GlobalOption<
	Env extends string,
	Default extends OptionDefault
> extends Option<Env, Default> {
	cli?:
		| GlobalCLIFlag<string, OptionDefault>[]
		| GlobalCLIFlag<string, OptionDefault>;
}

// Module and Action Flags types
/**
 * Declarative module-level flag.
 *
 * `__type` is a typing helper only and is not used at runtime.
 */
export type ModuleFlag<
	Long extends string = string,
	T = ParsedOptionValue
> = CLIFlag<Long, T> & {
	__type?: T;
};

/**
 * Declarative action-level flag.
 *
 * `__type` is a typing helper only and is not used at runtime.
 */
export type ActionFlag<
	Long extends string = string,
	T = ParsedOptionValue
> = CLIFlag<Long, T> & {
	__type?: T;
};

/**
 * Core and application metadata.
 *
 * - `core`: framework-owned metadata.
 * - `cli`: application metadata supplied by the developer.
 */
export type CoreMetaShape = {
	core: {
		version: string;
		build?: string;
		author: string;
		git?: string;
	},
	cli: {
		name?: string | undefined;
		version?: string | undefined;
		author?: string | undefined;
	}
}

/**
 * Ordered severity levels shared by events and textual outputs.
 *
 * Levels define severity and filtering order.
 * Terminal behavior is determined by event semantics,
 * not by the level alone.
 */
export enum CoreLevel {
	trace,
	debug,
	info,
	warning,
	error,
	fatal
}
export type LevelRecords = Record<string, CoreLevel>;

/**
 * Canonical string-to-enum mapping for Core severity levels.
 */
export const CoreLevelLabel = {
	trace: CoreLevel.trace,
	debug: CoreLevel.debug,
	info: CoreLevel.info,
	warning: CoreLevel.warning,
	error: CoreLevel.error,
	fatal: CoreLevel.fatal,
} as const satisfies LevelRecords;
