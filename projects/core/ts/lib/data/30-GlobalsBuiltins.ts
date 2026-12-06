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


// import { CoreGlobalsShape, GlobalOption } from "@types";
//
//
// export const GLOBAL_HELP_ENV = '_NODE_CLI_HELP';
// export const GLOBAL_VERSION_ENV = '_NODE_CLI_VERSION';
//
// const helpGlobal: GlobalOption<typeof GLOBAL_HELP_ENV, boolean> = {
// 	env: GLOBAL_HELP_ENV,
// 	default: false,
// 	description: "show help",
// 	cli: [{
// 		long: "help",
// 		short: "h",
// 		value: true
// 	}]
// }
//
// const versionGlobal: GlobalOption<typeof GLOBAL_VERSION_ENV, boolean> = {
// 	env: GLOBAL_VERSION_ENV,
// 	default: false,
// 	description: "show version",
// 	cli: [{
// 		long: "version",
// 		short: "v",
// 		value: true
// 	}]
// }
//
// /*
// 	Builtin Global Options full dict
// */
//
// export const BUILTIN_GLOBALS = {
// 	core: {
// 		help: helpGlobal,
// 		version: versionGlobal
// 	}
// } as const satisfies CoreGlobalsShape
// export type BuiltinGlobals = typeof BUILTIN_GLOBALS;
// export type FinalGlobals<TGlobals extends CoreGlobalsShape> = BuiltinGlobals & TGlobals;
