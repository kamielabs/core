// NOTE: Builders Role
// - Builders perform minimal checks only
// - Full validation (structure, duplicates, indexing) is handled by GlobalsManager
// - "core" and "actions" namespaces are RESERVED and cannot be overridden or extended
// - Builders run before the event system exists: static checks (builtin/custom collisions, structure) happen here, before any merge, and fail with CoreError
// - Open question (RFC-0002, not planned): keep builtins and customs separate for the whole runtime instead of merging them

import {
	BUILTIN_GLOBALS,
	BUILTIN_MODULES
} from "@data";

import type {
	FinalGlobals
} from "@data";

import type {
	CoreModulesShape,
	CustomGlobalsShape,
	CustomGlobalsWithModuleActions,
	GlobalsShape,
	ModuleInfos
} from "@types";

import { CoreError } from "@helpers";

/**
 * Collect global options declared by module default actions.
 *
 * The canonical module name is used as the global option name.
 * Original global option declarations are preserved.
 *
 * A module global exists only to select its module from a CLI
 * flag. It therefore requires a CLI flag and forbids any
 * environment variable, which would let the process environment
 * select a module without any command line input. The type
 * contract already forbids both cases; this check also covers
 * untyped declarations.
 */
function extractModuleGlobals(
	modules: CoreModulesShape
): GlobalsShape {

	const globals: GlobalsShape = {};

	const entries = Object.entries(modules) as
		Array<[string, ModuleInfos]>;

	for (const [moduleName, module] of entries) {

		const global =
			module.defaultAction?.__defaultAction__?.global;

		if (!global) continue;

		if ("env" in global) {
			throw new CoreError(
				"modulesUnexpectedGlobalEnv",
				`Module "${moduleName}" global must not declare an environment variable`
			);
		}

		if (!global.cli) {
			throw new CoreError(
				"modulesMissingGlobalCli",
				`Module "${moduleName}" global must declare a CLI flag`
			);
		}

		globals[moduleName] = global;
	}

	return globals;
}

/**
 * Build the final global declarations dictionary.
 *
 * Sources:
 * - builtin global declarations;
 * - builtin module declarations;
 * - custom global declarations;
 * - custom module declarations.
 *
 * Reserved groups:
 * - "core": builtin globals and builtin module globals;
 * - "actions": custom module globals.
 *
 * Operates exclusively on source declarations,
 * independently of other builders.
 *
 * Index construction and runtime resolution remain
 * the responsibility of GlobalsManager.
 */
export function buildGlobals<
	TCustomGlobals extends CustomGlobalsShape = {},
	TCustomModules extends CoreModulesShape = {}
>(
	custom?: TCustomGlobals,
	modules?: TCustomModules
): FinalGlobals<
	CustomGlobalsWithModuleActions<
		TCustomGlobals,
		TCustomModules
	>
> {

	// Protect reserved global group namespaces.
	for (const groupName of ["core", "actions"]) {

		if (custom && groupName in custom) {
			throw new CoreError(
				"globalsReservedNamespace",
				`"${groupName}" namespace is reserved and cannot be defined in custom globals`
			);
		}
	}

	// Developer globals keep a mandatory environment variable
	// and a castable default (string, number or boolean).
	for (const [groupName, group] of Object.entries(custom ?? {})) {

		for (const [optionName, option] of Object.entries(group)) {

			if (typeof option.env !== "string" || option.env.length === 0) {
				throw new CoreError(
					"globalsMissingEnv",
					`Global "${groupName}.${optionName}" must declare an environment variable`
				);
			}

			const defaultType = typeof option.default;

			if (defaultType !== "string" && defaultType !== "number" && defaultType !== "boolean") {
				throw new CoreError(
					"globalsInvalidDefault",
					`Global "${groupName}.${optionName}" default must be a string, number or boolean (got ${defaultType})`
				);
			}
		}
	}

	// Collect builtin global declarations.
	const core = {
		...BUILTIN_GLOBALS.core,
		...extractModuleGlobals(BUILTIN_MODULES)
	};

	// Collect custom module global declarations.
	const actions = extractModuleGlobals(modules ?? {});

	// Build final declarations.
	return {
		...BUILTIN_GLOBALS,
		...custom,
		core,
		actions
	} as FinalGlobals<
		CustomGlobalsWithModuleActions<
			TCustomGlobals,
			TCustomModules
		>
	>;
}
