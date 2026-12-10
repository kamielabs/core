// NOTE:
// - ModuleHelpers contains low-level utilities for module/action resolution
// - It is heavily used during parsing and index construction
// - Most logic here is deterministic and relies on pre-built indexes

// WARNING:
// - These helpers assume that indexes (ModuleIndex, ActionIndex, FlagIndexEntries) are already valid
// - No validation is performed here (delegated to Managers)
// - Incorrect indexes WILL lead to inconsistent parsing behavior

// TODO: ARCHITECTURE — Integrate into ctx.helpers.* (context-bound helpers)

import {
	ActionFlagIndexEntries,
	ActionIndex,
	FlagIndex,
	IndexedFlag,
	ModuleFlagIndexEntries,
	ModuleIndex,
	RuntimeCoreEvent,
	UsageRoute
} from "@types";

/**
 * ModulesHelpers
 *
 * helper class for:
 * - module/action resolution
 * - alias handling
 * - parser flag index construction
 *
 * Design:
 * - Pure functions (no side-effects)
 * - Operates on precomputed indexes
 */
export class ModulesHelpers {


	private constructor() { }

	public static create(): ModulesHelpers {
		return new ModulesHelpers();
	}

	/**
	 * Type guard: checks if object has "options"
	 */
	public hasOptions(obj: unknown): obj is { options: Record<string, any> } {
		return typeof obj === 'object' && obj !== null && "options" in obj;
	}

	/**
	 * Type guard: checks if object has "actions"
	 */
	public hasActions(obj: unknown): obj is { actions: Record<string, any> } {
		return typeof obj === 'object' && obj !== null && "actions" in obj;
	}

	/**
	 * Type guard: checks if object has "defaultAction"
	 */
	public hasDefaultAction(obj: unknown): obj is { defaultAction: Record<string, any> } {
		return typeof obj === 'object' && obj !== null && "defaultAction" in obj;
	}
	public resolveUsageRoute(
		events: RuntimeCoreEvent<string>[],
	): UsageRoute {
		if (events.length !== 1) {
			return "fullUsage";
		}

		const event = events[0]!;
		switch (event.name) {
			case 'CORE_PARSER_UNKNOWN_MODULE':
				return "fullUsage";
			case 'CORE_PARSER_MISSING_MODULE':
				return "fullUsage";
			case 'CORE_PARSER_UNKNOWN_ACTION':
				return "moduleUsage";
			case 'CORE_PARSER_MISSING_ACTION':
				return "moduleUsage";
			case 'CORE_PARSER_UNKNOWN_GLOBAL_FLAG':
				return "fullUsage";
			case 'CORE_PARSER_UNKNOWN_MODULE_FLAG':
				return "moduleUsage";
			case 'CORE_PARSER_UNKNOWN_ACTION_FLAG':
				return "actionUsage";
			case 'CORE_PARSER_DUPLICATE_FLAG':
				return "flagUsage";
			case 'CORE_PARSER_MISSING_FLAG_VALUE':
				return "flagUsage";
			case 'CORE_PARSER_UNEXPECTED_FLAG_VALUE':
				return "flagUsage";
			case 'CORE_PARSER_INVALID_SHORT_GROUP':
				return "flagUsage";
			default: return "fullUsage";
		}
	}
	/**
	 * buildModuleFlagIndex
	 *
	 * Builds the parser FlagIndex of ONE module: the module selected
	 * by the module keyword.
	 *
	 * Algorithm:
	 * 1. Read the precomputed local index of that module
	 * 2. Resolve the module DSL from the module index (dotted path,
	 *    sub-modules included)
	 * 3. For each CLI flag key:
	 *    - retrieve option metadata from DSL
	 *    - build IndexedFlag entry
	 *
	 * Notes:
	 * - Flags declared by other modules are NOT part of the result:
	 *   they reach the parser as unknown module flags
	 * - Two modules may declare the same spelling without collision
	 * - Unknown module or module without options → empty index
	 *
	 * Output:
	 * - { byKey: { "--flag": IndexedFlag, "-f": IndexedFlag } }
	 *
	 * @returns FlagIndex
	 */
	public buildModuleFlagIndex(
		moduleIndex: ModuleIndex,
		moduleFlags: ModuleFlagIndexEntries,
		moduleName: string
	): FlagIndex {

		const byKey: Record<string, IndexedFlag> = {};

		const moduleEntry = moduleFlags[moduleName];
		const moduleDSL = moduleIndex.byName[moduleName];

		if (!moduleEntry || !this.hasOptions(moduleDSL)) return { byKey };

		for (const key in moduleEntry.byKey) {

			const opt = moduleEntry.byKey[key];
			if (!opt) continue;

			const cliOption = moduleDSL.options[opt.optionName as keyof typeof moduleDSL.options];
			if (!cliOption) continue;

			byKey[key] = {
				key,
				raw: key.replace(/^-+/, ""),
				kind: key.startsWith("--") ? "long" : "short",
				optionName: opt.optionName,
				groupName: moduleName,
				cliOption
			};
		}

		return { byKey };
	}

	/**
	 * buildActionFlagIndex
	 *
	 * Builds the parser FlagIndex of ONE action: the action selected
	 * by the action keyword (or the module defaultAction).
	 *
	 * Algorithm:
	 * 1. Read the precomputed local index of that module action
	 * 2. Resolve module DSL (module index, dotted path) and action container:
	 *    - module.actions
	 *    - OR module.defaultAction
	 * 3. Map each flag key to an IndexedFlag entry
	 *
	 * Notes:
	 * - Flags declared by other actions (same module or not) are NOT
	 *   part of the result: they reach the parser as unknown action flags
	 * - Unknown module/action or action without options → empty index
	 *
	 * @returns FlagIndex
	 */
	public buildActionFlagIndex(
		moduleIndex: ModuleIndex,
		actionFlags: ActionFlagIndexEntries,
		moduleName: string,
		actionName: string
	): FlagIndex {

		const byKey: Record<string, IndexedFlag> = {};

		const actionEntry = actionFlags[moduleName]?.[actionName];
		const moduleDSL = moduleIndex.byName[moduleName];

		if (!actionEntry || !moduleDSL) return { byKey };

		const container =
			this.hasActions(moduleDSL)
				? moduleDSL.actions
				: this.hasDefaultAction(moduleDSL)
					? moduleDSL.defaultAction
					: undefined;

		if (!container) return { byKey };

		const actionDSL = container[actionName as keyof typeof container];

		if (!this.hasOptions(actionDSL)) return { byKey };

		for (const key in actionEntry.byKey) {

			const opt = actionEntry.byKey[key];
			if (!opt) continue;

			const cliOption = actionDSL.options[opt.optionName as keyof typeof actionDSL.options];
			if (!cliOption) continue;

			byKey[key] = {
				key,
				raw: key.replace(/^-+/, ""),
				kind: key.startsWith("--") ? "long" : "short",
				optionName: opt.optionName,
				groupName: moduleName,
				cliOption
			};
		}

		return { byKey };
	}

	/**
	 * moduleCommand
	 *
	 * Command line form of a canonical module path: one keyword
	 * per level ("workspaces.exclusions" → "workspaces exclusions").
	 */
	public moduleCommand(modulePath: string): string {
		return modulePath.split(".").join(" ");
	}

	/**
	 * actionKey
	 *
	 * Generates a unique action key.
	 *
	 * Format:
	 * - "module.action"
	 */
	public actionKey(module: string, action: string): string {
		return `${module}.${action}`;
	}

	/**
	 * moduleExists
	 *
	 * Checks if a module exists by:
	 * - direct name
	 * - alias
	 */
	public moduleExists(index: ModuleIndex, name: string): boolean {

		if (index.byName[name]) return true;

		if (index.byAlias[name]) return true;

		return false;
	}

	/**
	 * resolveModuleName
	 *
	 * Resolves module name from:
	 * - direct name
	 * - alias
	 *
	 * Fallback:
	 * - returns input if not found
	 */
	public resolveModuleName(index: ModuleIndex, name: string): string {

		if (index.byName[name]) return name;

		const alias = index.byAlias[name];

		if (alias) return alias;

		return name;
	}

	/**
	 * actionExists
	 *
	 * Checks if an action exists within a module:
	 * - by name
	 * - by alias
	 */
	public actionExists(
		index: ActionIndex,
		module: string,
		action: string
	): boolean {

		const moduleActions = index.byModule[module];

		if (!moduleActions) return false;

		if (moduleActions.byName[action]) return true;

		if (moduleActions.byAlias[action]) return true;

		return false;
	}

	/**
	 * resolveActionName
	 *
	 * Resolves action name from:
	 * - direct name
	 * - alias
	 *
	 * Fallback:
	 * - returns input if not found
	 */
	public resolveActionName(
		index: ActionIndex,
		module: string,
		action: string
	): string {

		const moduleActions = index.byModule[module];

		if (!moduleActions) return action;

		if (moduleActions.byName[action]) return action;

		const alias = moduleActions.byAlias[action];

		if (alias) return alias;

		return action;
	}

	/**
	 * Determine whether a global option represents
	 * a declared module entry point.
	 *
	 * Module global options belong exclusively to
	 * the reserved "core" and "actions" groups.
	 *
	 * The global option name matches the canonical
	 * module name.
	 */
	public isGlobalModule(
		moduleIndex: ModuleIndex,
		groupName: string,
		optionName: string
	): boolean {

		if (groupName !== "core" && groupName !== "actions") {
			return false;
		}

		const module = moduleIndex.byName[optionName];

		return !!module?.defaultAction?.__defaultAction__?.global;
	}
}
