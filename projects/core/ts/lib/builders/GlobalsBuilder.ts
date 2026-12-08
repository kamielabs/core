// NOTE: Builders Role
// - Builders perform minimal checks only
// - Full validation (structure, duplicates, indexing) is handled by GlobalsManager
// - "core" and "actions" namespaces are RESERVED and cannot be overridden or extended

import {
	BUILTIN_GLOBALS,
	BUILTIN_MODULES
} from "@data";

import type {
	FinalGlobals
} from "@data";

import type {
	CoreGlobalsShape,
	CoreModulesShape,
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
	TCustomGlobals extends CoreGlobalsShape = {},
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
				"globalsNamespace",
				`"${groupName}" namespace is reserved and cannot be defined in custom globals`
			);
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
