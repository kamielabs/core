import { CoreHelpers, ModulesHelpers, ParserHelpers } from "@helpers";

export interface HelpersContext {
	core: CoreHelpers
	parser: ParserHelpers
	modules: ModulesHelpers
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
