/**
 * Primitive value domain supported by Core options and flags.
 */
export type ParsedOptionValue = string | boolean | number | undefined;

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
	Default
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
 * CLI flag variant that requires a user-provided value.
 *
 * `valueHint` is descriptive only and documents the expected input shape.
 */
export type CLIFlagWithValue<Long extends string = string> =
	BaseCLIFlag<Long> & {
		valueHint: string;
		value?: never;
	};

/**
 * CLI flag variant that resolves to a fixed preset value.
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
 * - require a user value
 * - inject a preset runtime value
 */
export type CLIFlag<
	Long extends string = string,
	T = ParsedOptionValue
> =
	| CLIFlagWithValue<Long>
	| CLIFlagWithPreset<Long, T>;

/**
 * Global option shape.
 *
 * Global options extend base options with optional CLI bindings.
 */
export interface GlobalOption<Env extends string, Default> extends Option<Env, Default> {
	cli?: CLIFlag[] | CLIFlag;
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
