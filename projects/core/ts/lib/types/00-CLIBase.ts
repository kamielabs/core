/**
 * Primitive value domain supported by Core options and flags.
 */
export type ParsedOptionValue = string | boolean | number | undefined;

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
	cli?: CLIFlag[];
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
 * Canonical CoreError names currently supported by the core.
 */
export type CoreErrorName =
	| 'CORE_CLI_DUPLICATE_INSTANCE'
	| 'CORE_EVENTS_RESERVED_NAMESPACE'
	| 'CORE_EVENTS_TERMINAL_DISPATCH_FAILED'
	| 'CORE_EVENTS_INVALID_KEY'
	| 'CORE_EVENTS_DUPLICATE_KEY'
	| 'CORE_EVENTS_DUPLICATE_NAME'
	| 'CORE_CHANNELS_DUPLICATE_NAME'
	| 'CORE_STAGE_FILE_DUPLICATE'
	| 'CORE_STAGE_PROP_DUPLICATE'
	| 'CORE_STAGE_FILE_MISSING'
	| 'CORE_STAGE_LANG_MISSING'
	| 'CORE_I18N_RESERVED_NAMESPACE'
	| 'CORE_I18N_DUPLICATE_MESSAGE'
	| 'CORE_I18N_INVALID_KEY'
	| 'CORE_GLOBALS_RESERVED_NAMESPACE'
	| 'CORE_MODULES_RESERVED_NAMESPACE'
	| 'CORE_UNKNOWN_ERROR';

/**
 * Canonical CoreError codes currently supported by the core.
 */
export type CoreErrorCode =
	| 'F00001' // CLI_INSTANCE_DUPLICATE
	| 'F00100' // EVENT_RESERVED_NAMESPACE
	| 'F00101' // EVENT_INVALID_KEY
	| 'F00102' // EVENT_DUPLICATE_KEY
	| 'F00103' // EVENT_DUPLICATE_NAME
	| 'F00104' // CHANNEL_DUPLICATE_NAME
	| 'F00105' // TERMINAL_DISPATCH_FAILED
	| 'F00300' // STAGE_FILE_DUPLICATE
	| 'F00301' // STAGE_PROP_DUPLICATE
	| 'F00302' // STAGE_FILE_MISSING
	| 'F00303' // STAGE_LANG_MISSING
	| 'F00400' // I18N_RESERVED_NAMESPACE
	| 'F00401' // I18N_MESSAGE_DUPLICATE
	| 'F00402' // I18N_INVALID_KEY
	| 'F00500' // GLOBALS_RESERVED_NAMESPACE
	| 'F00700' // MODULES_RESERVED_NAMESPACE
	| 'F99999' // UNKNOWN_ERROR
	;

/**
 * Structural dictionary shape used by the CoreError registry.
 *
 * The outer key is an internal programmatic key.
 * Each entry stores the public name, code and source metadata.
 */
export type CoreErrorsShape = {
	[CodeKey in string]: {
		name: CoreErrorName,
		code: CoreErrorCode,
		source: string,
	}
}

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
