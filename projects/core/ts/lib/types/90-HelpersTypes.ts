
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

// Paths Management
export interface PathAlias {
	value: string;
	rootOnly: boolean;
}

export type PathAliases = Record<string, PathAlias>;

export interface ResolvePathOptions {
	aliases?: PathAliases;
	env?: Record<string, string | undefined>;
	strict?: boolean;
}

export type JsonPrimitive =
	| string
	| number
	| boolean
	| null;

export type JsonValue =
	| JsonPrimitive
	| JsonObject
	| JsonValue[];

export type JsonObject = {
	[key: string]: JsonValue;
};

export enum LoadJsonFileError {
	FileNotFound,
	ReadFailed,
	InvalidJson
}

export type LoadJsonFileResult =
	| {
		ok: true;
		data: JsonObject;
	}
	| {
		ok: false;
		error: LoadJsonFileError;
	};
