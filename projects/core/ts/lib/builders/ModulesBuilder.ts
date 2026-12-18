// NOTE:
// - Builders perform minimal validation only
// - Full validation (actions structure, flags, indexing, etc.) is handled by ModulesManager
// - Built-in modules (every BUILTIN_MODULES key) are RESERVED and cannot be overridden
// - The module TREE shape (containers, depth, names) is validated here: it is
//   static, needs no event system, and the types cannot protect untyped input
// - Builders run before the event system exists: static checks (builtin/custom collisions, structure) happen here, before any merge, and fail with CoreError
// - Open question (RFC-0002, not planned): keep builtins and customs separate for the whole runtime instead of merging them

import { BUILTIN_MODULES, MODULES_MAX_DEPTH } from "@data";
import { CoreModulesShape } from "@types";
import { CoreError } from "@helpers";

/**
 * buildModules
 *
 * Merges built-in modules with user-defined modules.
 *
 * Lifecycle position:
 * - executed during `CLI.init()` static bootstrap
 * - runs before managers exist
 * - cannot rely on the core event system yet
 * - therefore reports failures through `CoreError` only
 *
 * Responsibilities:
 * - Prevent override of reserved built-in modules (every BUILTIN_MODULES key)
 * - Validate the module tree shape (see validateModuleTree)
 * - Perform shallow merge
 * - Preserve typing
 *
 * Non-responsibilities:
 * - No deep validation (actions, flags, structure)
 * - No index building
 * - No runtime guarantees
 *
 * These are handled later by ModulesManager.
 *
 * Architectural note:
 * - this builder is expected to disappear with RFC-0002 once validation/indexing
 *   fully moves into manager initialization
 *
 * @template TCustomModules - Custom modules shape
 * @param custom - Optional custom modules definition
 *
 * @throws CoreError if a reserved module is overridden
 * @throws CoreError if the module tree shape is invalid
 *
 * @returns Merged modules dictionary (builtins + custom)
 */
export function buildModules<
	TCustomModules extends CoreModulesShape = {}
>(
	custom?: TCustomModules
) {

	/**
	 * Clone built-ins to avoid accidental mutation.
	 */
	const validatedBuiltins = { ...BUILTIN_MODULES };

	/**
	 * Prevent override of reserved modules.
	 *
	 * Invariant:
	 * - every builtin module name is reserved (derived from
	 *   BUILTIN_MODULES, never hard-coded)
	 * - Users cannot redefine them
	 */
	if (custom) {
		for (const key in custom) {
			if (Object.hasOwn(validatedBuiltins, key)) {
				throw new CoreError(
					"modulesReservedNamespace",
					`Module "${key}" is reserved and cannot be overridden`
				);
			}
		}
	}

	/**
	 * Validate the module tree, builtins included (top-level
	 * names and aliases share one namespace).
	 */
	validateModuleTree({ ...validatedBuiltins, ...custom });

	/**
	 * Fast path: no custom modules provided.
	 */
	if (!custom) {
		return validatedBuiltins as typeof BUILTIN_MODULES & TCustomModules;
	}

	/**
	 * Merge built-in and custom modules.
	 *
	 * NOTE:
	 * - Reserved modules are protected
	 * - Other modules are freely extendable
	 */
	const merged = {
		...validatedBuiltins,
		...custom
	} as const;

	return merged as typeof BUILTIN_MODULES & TCustomModules;
}

// -----------------------------------------------------
// MODULE TREE VALIDATION
// -----------------------------------------------------

/**
 * Type guard: plain object record.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Keys a container module cannot declare: a container only routes
 * to its sub-modules.
 */
const containerForbiddenKeys = ["options", "actions", "defaultAction", "singleAction"] as const;

/**
 * validateModuleTree
 *
 * Validates the shape of a module dictionary and of its sub-modules.
 *
 * Rules (each one is also enforced by the module types, re-checked
 * here for untyped declarations):
 * - module names and aliases are non-empty and contain no "." (the
 *   dot separates the segments of a module path);
 * - names and aliases are unique among siblings (a module name or
 *   alias cannot reuse a sibling name or alias);
 * - a container (`modules`) declares no flags and no action
 *   container, and has at least one sub-module;
 * - nesting stops at MODULES_MAX_DEPTH levels;
 * - a sub-module declares no global entry point and no single action.
 *
 * @param modules - Module dictionary of one level
 * @param parentPath - Dotted path of the enclosing container ("" at top level)
 * @param depth - Level of the modules in `modules` (1 at top level)
 *
 * @throws CoreError on the first invalid declaration
 */
function validateModuleTree(
	modules: Record<string, unknown>,
	parentPath = "",
	depth = 1
): void {

	const siblings = new Map<string, string>();

	const claim = (key: string, owner: string, kind: "name" | "alias") => {
		if (key === "" || key.includes(".")) {
			throw new CoreError(
				"modulesInvalidName",
				`Module ${kind} "${key}" of "${owner}" must be non-empty and must not contain "."`
			);
		}
		const previous = siblings.get(key);
		if (previous !== undefined) {
			throw new CoreError(
				"modulesDuplicateName",
				`Module ${kind} "${key}" of "${owner}" is already used by "${previous}"`
			);
		}
		siblings.set(key, owner);
	};

	for (const [name, module] of Object.entries(modules)) {

		const path = parentPath === "" ? name : `${parentPath}.${name}`;

		claim(name, path, "name");

		if (!isRecord(module)) continue;

		const aliases = module["aliases"];
		if (Array.isArray(aliases)) {
			for (const alias of aliases) {
				if (typeof alias === "string") claim(alias, path, "alias");
			}
		}

		if (depth > 1) {
			const defaultAction = module["defaultAction"];
			const hasGlobal =
				isRecord(defaultAction)
				&& isRecord(defaultAction["__defaultAction__"])
				&& "global" in defaultAction["__defaultAction__"];

			if (hasGlobal || "singleAction" in module) {
				throw new CoreError(
					"modulesInvalidSubModule",
					`Sub-module "${path}" cannot declare ${hasGlobal ? "a global entry point" : "a single action"}: only top-level modules can`
				);
			}
		}

		if (!("modules" in module)) continue;

		const subModules = module["modules"];

		for (const key of containerForbiddenKeys) {
			if (key in module) {
				throw new CoreError(
					"modulesInvalidContainer",
					`Container module "${path}" cannot declare "${key}": a container only declares sub-modules`
				);
			}
		}

		if (!isRecord(subModules) || Object.keys(subModules).length === 0) {
			throw new CoreError(
				"modulesInvalidContainer",
				`Container module "${path}" must declare at least one sub-module`
			);
		}

		if (depth >= MODULES_MAX_DEPTH) {
			throw new CoreError(
				"modulesInvalidDepth",
				`Module "${path}" cannot declare sub-modules: modules nest up to ${MODULES_MAX_DEPTH} levels`
			);
		}

		validateModuleTree(subModules, path, depth + 1);
	}
}
