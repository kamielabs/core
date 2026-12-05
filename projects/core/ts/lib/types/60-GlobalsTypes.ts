import { FinalGlobals } from "@data";
import {
	GlobalOption,
	ParsedOptionValue,
	FlagIndex,
	WidenLiteral
} from "@types";

/**
 * Environment variable binding within a global option group.
 *
 * Identifies the owning group and its associated logical option.
 */
export interface EnvIndexEntry {
	env: string;
	optionName: string;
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

export type GlobalsShape = Record<
	string,
	GlobalOption<string, ParsedOptionValue>
>;

export type CoreGlobalsShape = Record<string, GlobalsShape>;

export interface CoreGlobalsDecl<
	TGlobals extends CoreGlobalsShape
> {
	options: FinalGlobals<TGlobals>;
	flagIndex: FlagIndex;
	envIndex: EnvIndex;
}

export type RuntimeGlobalOption = Record<string, ParsedOptionValue>;

export type RuntimeGlobalOptions = Record<string, RuntimeGlobalOption>;

/**
 * Mutable global options during globals resolution
 * and developer hook execution.
 */
export type RuntimeGlobalsDraft = {
	[Group in string]: {
		[Key in string]: ParsedOptionValue;
	};
};

/**
 * Immutable global options finalized after globals resolution.
 */
export type RuntimeGlobalsFacts = {
	readonly [Group in string]: {
		readonly [Key in string]: ParsedOptionValue;
	};
};

type ExtractGlobalsGroupValues<TGroup> = {
	[K in keyof TGroup]:
	TGroup[K] extends GlobalOption<string, infer D>
	? WidenLiteral<D>
	: ParsedOptionValue;
};

export type ExtractGlobalsValues<TGlobals extends CoreGlobalsShape> = {
	[G in keyof FinalGlobals<TGlobals>]:
	ExtractGlobalsGroupValues<FinalGlobals<TGlobals>[G]>;
};

export type ExtractGlobals<TGlobals extends CoreGlobalsShape> = {
	[G in keyof FinalGlobals<TGlobals>]: {
		[K in keyof FinalGlobals<TGlobals>[G]]:
		FinalGlobals<TGlobals>[G][K] extends GlobalOption<string, infer D>
		? WidenLiteral<D>
		: ParsedOptionValue;
	}
};
