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
	| 'core.cli.duplicate.instance'
	| 'core.events.reserved.namespace'
	| 'core.events.fatal.terminal.dispatch'
	| 'core.events.invalid.key'
	| 'core.events.duplicate.key'
	| 'core.events.duplicate.name'
	| 'core.channels.duplicate.name'
	| 'core.channels.invalid.listener.level'
	| 'core.stages.duplicate.file'
	| 'core.stages.duplicate.prop'
	| 'core.stages.missing.file'
	| 'core.stages.missing.lang'
	| 'core.stages.invalid.default'
	| 'core.i18n.duplicate.text'
	| 'core.globals.reserved.namespace'
	| 'core.globals.missing.env'
	| 'core.globals.invalid.default'
	| 'core.modules.reserved.namespace'
	| 'core.modules.unexpected.global.env'
	| 'core.modules.missing.global.cli'
	| 'core.modules.invalid.name'
	| 'core.modules.invalid.container'
	| 'core.modules.invalid.depth'
	| 'core.modules.invalid.sub.module'
	| 'core.modules.duplicate.name'
	| 'core.unknown.error';

/**
 * Error codes registered by the current CoreError registry.
 *
 * Codes identify structural error definitions independently
 * of their rendered descriptions.
 */
export type CoreErrorCode =
	| 'F00001' // core.cli.duplicate.instance
	| 'F00100' // core.events.reserved.namespace
	| 'F00101' // core.events.invalid.key
	| 'F00102' // core.events.duplicate.key
	| 'F00103' // core.events.duplicate.name
	| 'F00104' // core.channels.duplicate.name
	| 'F00105' // core.events.fatal.terminal.dispatch
	| 'F00106' // core.channels.invalid.listener.level
	| 'F00300' // core.stages.duplicate.file
	| 'F00301' // core.stages.duplicate.prop
	| 'F00302' // core.stages.missing.file
	| 'F00303' // core.stages.missing.lang
	| 'F00304' // core.stages.invalid.default
	| 'F00401' // core.i18n.duplicate.text
	| 'F00600' // core.globals.reserved.namespace
	| 'F00601' // core.globals.missing.env
	| 'F00602' // core.globals.invalid.default
	| 'F00700' // core.modules.reserved.namespace
	| 'F00701' // core.modules.unexpected.global.env
	| 'F00702' // core.modules.missing.global.cli
	| 'F00703' // core.modules.invalid.name
	| 'F00704' // core.modules.invalid.container
	| 'F00705' // core.modules.invalid.depth
	| 'F00706' // core.modules.invalid.sub.module
	| 'F00707' // core.modules.duplicate.name
	| 'F99999'; // core.unknown.error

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
