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
