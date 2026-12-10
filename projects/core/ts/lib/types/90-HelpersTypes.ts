import { OptionDefault } from "@types";

// -----------------------------------------------------
// IMMUTABLE DATA CONTRACTS
// -----------------------------------------------------

/**
 * Recursively projects a data structure as read-only.
 *
 * Preserves primitive values, optional properties,
 * declaration keys, arrays and tuple structures.
 *
 * NOTE:
 * - Intended for plain Core data structures.
 *
 * WARNING:
 * - This is a compile-time protection only.
 * - Runtime immutability must be enforced separately.
 */
export type DeepReadonly<T> =
	T extends object
	? { readonly [K in keyof T]: DeepReadonly<T[K]> }
	: T;
// -----------------------------------------------------
// CORE ERROR CONTRACTS
// -----------------------------------------------------

/**
 * Names registered by the current CoreError registry.
 *
 * Used for structural failures occurring during Core
 * construction and selected runtime failure scenarios.
 *
 * The error registry contract remains subject to future
 * error handling and lifecycle consolidation.
 */
export type CoreErrorName =
	| 'CORE_CLI_DUPLICATE_INSTANCE'
	| 'CORE_EVENTS_RESERVED_NAMESPACE'
	| 'CORE_EVENTS_TERMINAL_DISPATCH_FAILED'
	| 'CORE_EVENTS_INVALID_KEY'
	| 'CORE_EVENTS_DUPLICATE_KEY'
	| 'CORE_EVENTS_DUPLICATE_NAME'
	| 'CORE_CHANNELS_DUPLICATE_NAME'
	| 'CORE_CHANNELS_INVALID_LISTENER_LEVEL'
	| 'CORE_STAGE_FILE_DUPLICATE'
	| 'CORE_STAGE_PROP_DUPLICATE'
	| 'CORE_STAGE_FILE_MISSING'
	| 'CORE_STAGE_LANG_MISSING'
	| 'CORE_STAGE_INVALID_DEFAULT'
	| 'CORE_I18N_RESERVED_NAMESPACE'
	| 'CORE_I18N_DUPLICATE_MESSAGE'
	| 'CORE_I18N_INVALID_KEY'
	| 'CORE_GLOBALS_RESERVED_NAMESPACE'
	| 'CORE_GLOBALS_MISSING_ENV'
	| 'CORE_GLOBALS_INVALID_DEFAULT'
	| 'CORE_MODULES_RESERVED_NAMESPACE'
	| 'CORE_MODULES_GLOBAL_ENV_FORBIDDEN'
	| 'CORE_MODULES_GLOBAL_MISSING_CLI'
	| 'CORE_MODULES_INVALID_NAME'
	| 'CORE_MODULES_INVALID_CONTAINER'
	| 'CORE_MODULES_MAX_DEPTH'
	| 'CORE_MODULES_INVALID_SUBMODULE'
	| 'CORE_MODULES_DUPLICATE_NAME'
	| 'CORE_UNKNOWN_ERROR';

/**
 * Error codes registered by the current CoreError registry.
 *
 * Codes identify structural error definitions independently
 * of their rendered descriptions.
 */
export type CoreErrorCode =
	| 'F00001' // CLI_INSTANCE_DUPLICATE
	| 'F00100' // EVENT_RESERVED_NAMESPACE
	| 'F00101' // EVENT_INVALID_KEY
	| 'F00102' // EVENT_DUPLICATE_KEY
	| 'F00103' // EVENT_DUPLICATE_NAME
	| 'F00104' // CHANNEL_DUPLICATE_NAME
	| 'F00105' // TERMINAL_DISPATCH_FAILED
	| 'F00106' // CHANNELS_INVALID_LISTENER_LEVEL
	| 'F00300' // STAGE_FILE_DUPLICATE
	| 'F00301' // STAGE_PROP_DUPLICATE
	| 'F00302' // STAGE_FILE_MISSING
	| 'F00303' // STAGE_LANG_MISSING
	| 'F00304' // STAGE_INVALID_DEFAULT
	| 'F00400' // I18N_RESERVED_NAMESPACE
	| 'F00401' // I18N_MESSAGE_DUPLICATE
	| 'F00402' // I18N_INVALID_KEY
	| 'F00500' // GLOBALS_RESERVED_NAMESPACE
	| 'F00501' // GLOBALS_MISSING_ENV
	| 'F00502' // GLOBALS_INVALID_DEFAULT
	| 'F00700' // MODULES_RESERVED_NAMESPACE
	| 'F00701' // MODULES_GLOBAL_ENV_FORBIDDEN
	| 'F00702' // MODULES_GLOBAL_MISSING_CLI
	| 'F00703' // MODULES_INVALID_NAME
	| 'F00704' // MODULES_INVALID_CONTAINER
	| 'F00705' // MODULES_MAX_DEPTH
	| 'F00706' // MODULES_INVALID_SUBMODULE
	| 'F00707' // MODULES_DUPLICATE_NAME
	| 'F99999'; // UNKNOWN_ERROR

/**
 * Structural dictionary shape used by the CoreError registry.
 *
 * The outer key identifies an internal error definition.
 * Each entry stores its canonical name, code and source
 * metadata.
 */
export type CoreErrorsShape = {
	[CodeKey in string]: {
		name: CoreErrorName;
		code: CoreErrorCode;
		source: string;
	};
};

// -----------------------------------------------------
// VALUE CASTING
// -----------------------------------------------------

/**
 * Result of casting a raw environment, stage file or CLI string
 * to the type of an option default value.
 *
 * Failures carry the expected primitive type so callers can
 * report an explicit error event.
 */
export type CastValueResult =
	| { ok: true; value: OptionDefault }
	| { ok: false; expected: "boolean" | "number" };

// -----------------------------------------------------
// PATH RESOLUTION
// -----------------------------------------------------

/**
 * Declarative path alias replacement.
 */
export interface PathAlias {
	/** Replacement value, potentially containing ENV references. */
	value: string;

	/**
	 * Restrict replacement to a complete leading path alias.
	 *
	 * When false, all occurrences of the alias are replaced.
	 */
	rootOnly: boolean;
}

/**
 * Dictionary of supported path alias definitions.
 *
 * Keys represent the alias spellings recognized by
 * the path expansion helper.
 */
export type PathAliases = Record<string, PathAlias>;

/**
 * Configuration of path expansion and normalization.
 *
 * Path resolution does not guarantee that the resulting
 * path is absolute or exists on the filesystem.
 */
export interface ResolvePathOptions {
	/**
	 * Alternative path alias dictionary.
	 *
	 * Replaces the builtin dictionary when supplied.
	 */
	aliases?: PathAliases;

	/**
	 * Environment variable dictionary used during expansion.
	 *
	 * Defaults to process.env.
	 */
	env?: Record<string, string | undefined>;

	/**
	 * Throw when a referenced environment variable is missing.
	 *
	 * When disabled, missing variables are replaced
	 * with an empty string.
	 *
	 * @default true
	 */
	strict?: boolean;
}

// -----------------------------------------------------
// JSON DATA CONTRACTS
// -----------------------------------------------------

/**
 * Primitive value supported by JSON documents.
 */
export type JsonPrimitive =
	| string
	| number
	| boolean
	| null;

/**
 * Recursive representation of a JSON value.
 *
 * Supports primitive values, JSON objects and arrays
 * containing other JSON values.
 */
export type JsonValue =
	| JsonPrimitive
	| JsonObject
	| JsonValue[];

/**
 * JSON object indexed by string property names.
 *
 * Excludes arrays and primitive values at the object root.
 */
export type JsonObject = {
	[key: string]: JsonValue;
};

// -----------------------------------------------------
// JSON FILE LOADING
// -----------------------------------------------------

/**
 * Failure categories reported by the JSON file loader.
 */
export enum LoadJsonFileError {
	/** File path unavailable, unresolved or nonexistent. */
	FileNotFound,

	/** Filesystem access or file reading failed. */
	ReadFailed,

	/** Invalid JSON syntax or unsupported non-object root. */
	InvalidJson
}

/**
 * String-to-enum mapping contract for JSON loading errors.
 */
export type LoadJsonFileErrorRecords =
	Record<string, LoadJsonFileError>;

/**
 * Canonical string-to-enum mapping for JSON loading errors.
 */
export const LoadJsonFileErrorLabel = {
	fileNotFound: LoadJsonFileError.FileNotFound,
	readFailed: LoadJsonFileError.ReadFailed,
	invalidJson: LoadJsonFileError.InvalidJson
} as const satisfies LoadJsonFileErrorRecords;

/**
 * Discriminated result of loading a JSON object from a file.
 *
 * Successful results expose the parsed JSON object.
 * Failed results expose a normalized loading error category.
 *
 * Interpretation of the loaded object and reporting of
 * domain-specific errors remain the consumer's responsibility.
 */
export type LoadJsonFileResult =
	| {
		ok: true;
		data: JsonObject;
	}
	| {
		ok: false;
		error: LoadJsonFileError;
	};
