import { CoreModulesShape } from "@types";

export const BUILTIN_MODULES = {
	help: {
		description: "Display help information",
		defaultAction: {
			__defaultAction__: {
				global: {
					default: false,
					description: "Show help",
					cli: {
						long: "help",
						description: "Show help global flag",
						short: "h",
						value: true
					}
				},
				description: "Show help",
				options: {
					fullHelp: {
						description: "Display Full Help",
						long: 'full',
						short: 'f',
						aliases: ["F", "all", "A"],
						value: true
					},
					allModules: {
						description: "Display all available modules",
						long: "modules-all",
						short: "M",
						value: true
					},
					stageOption: {
						description: "Display current stage option detail",
						long: "stage-env",
						short: "s",
						valueHint: "<STAGE_ENV_VAR>"
					},
					allStageOptions: {
						description: "Display current stage all options",
						long: "stage-envs-all",
						short: "S",
						value: true
					},
					globalOption: {
						description: "Display global option details",
						long: "global",
						short: 'g',
						valueHint: "<-f/--flag/GLOBAL_ENV_VAR>"
					},
					allGlobalOptions: {
						description: "Display all globals",
						long: "globals-all",
						short: "G",
						value: true
					}
				},
				argsHint: ["[module]", "<module> <action>", "<module> <--flag/-f>", "<module> <action> <--flag/-f>"]
			}
		}
	},
	version: {
		description: "Show CLI version (and Core Build)",
		defaultAction: {
			__defaultAction__: {
				description: "Show Version",
				global: {
					default: false,
					description: "Show version",
					cli: {
						long: "version",
						description: "Show version global flag",
						short: "v",
						value: true
					}
				},
			}
		}
	}
} satisfies CoreModulesShape;

export type BuiltinModules = typeof BUILTIN_MODULES;

/**
 * Maximum module nesting depth: a top-level module, its
 * sub-modules and their sub-modules (e.g. "a.b.c").
 *
 * Enforced by the module types (two container levels) and
 * re-checked by buildModules for untyped declarations.
 */
export const MODULES_MAX_DEPTH = 3;
export type FinalModules<TModules extends CoreModulesShape> = BuiltinModules & TModules;
