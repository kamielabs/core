import type {
	BuiltinModules
} from "./40-ModulesBuiltins";

import type {
	CoreGlobalsShape,
	ExtractModuleGlobals
} from "@types";

/**
 * Core-owned global option declarations.
 *
 * Global options declared by builtin modules are collected
 * separately by GlobalsBuilder.
 */
export const BUILTIN_GLOBALS = {
	core: {}
} satisfies CoreGlobalsShape;

/**
 * Final builtin global declarations.
 *
 * Combines standalone builtin globals with global options
 * originating from builtin module declarations.
 */
export type BuiltinGlobals = typeof BUILTIN_GLOBALS & {
	core: ExtractModuleGlobals<BuiltinModules>;
};

/**
 * Final global declarations.
 */
export type FinalGlobals<
	TGlobals extends CoreGlobalsShape
> = BuiltinGlobals & TGlobals;
