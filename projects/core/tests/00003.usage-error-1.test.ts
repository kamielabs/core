import { expect } from "vitest";
import { outputs } from "./lib/outputs";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Usage Errors Tests",
	cli: {
		modules: {
			test: {
				description: "Test Module for VITESTS",
				actions: {
					test: {
						description: "First Test Action for VITESTS"
					},
					test2: {
						description: "Second Test Action for VITESTS"
					}
				}
			}

		}
	},
	tests: [
		{
			name: "error falls back to usage error on unknown global flag",
			args: ["-u", "test", "test"],
			expectedExitCode: 1,
			expectOutput: [outputs.unknownGlobalFlagError, outputs.globalsHelpUsage]
		}, {
			name: "error falls back to usage error on unknown module",
			args: ["unknown"],
			expectedExitCode: 1,
			expectOutput: [outputs.unknownModuleError, outputs.modulesHelpUsage]
		}, {
			name: "error falls back to usage error on unknown module flag",
			args: ["test", "-u", "test"],
			expectedExitCode: 1,
			expectOutput: [outputs.unknownModuleFlagError, outputs.moduleHelpUsage]
		}, {
			name: "error falls back to usage error on unknown action",
			args: ["test", "unknown"],
			expectedExitCode: 1,
			expectOutput: [outputs.unknownActionError, outputs.moduleHelpUsage]
		}, {
			name: "error falls back to usage error on unknown action flag",
			args: ["test", "test", "-u"],
			expectedExitCode: 1,
			expectOutput: [outputs.unknownActionFlagError, outputs.actionHelpUsage]
		}
	]
});

createRuntimeTests({
	describe: "Invalid command arguments",
	cli: {
		modules: {
			test: {
				actions: {
					build: {
						options: {
							target: { long: "target", short: "t", valueHint: "VALUE" },
							verbose: { long: "verbose", short: "b", value: true }
						}
					}
				}
			}
		}
	},
	setup(cli) {
		const state = { calls: 0 };
		cli.hooks().onModuleAction("test", "build", () => { state.calls++; });
		return state;
	},
	tests: [
		{ name: "missing module", args: [], expectOutput: ["Module is missing", outputs.modulesHelpUsage] },
		{ name: "missing action", args: ["test"], expectOutput: ["Action for module test is missing", outputs.moduleHelpUsage] },
		{ name: "missing long flag value", args: ["test", "build", "--target"], expectOutput: ['Flag "--target" requires a value'] },
		{ name: "space-separated flag value", args: ["test", "build", "-t", "web"], expectOutput: ['Flag "-t" requires a value'] },
		{ name: "value on a preset flag", args: ["test", "build", "--verbose=x"], expectOutput: ['Flag "--verbose" does not accept a value'] },
		{ name: "value flag before end of group", args: ["test", "build", "-tb"], expectOutput: ["cannot appear before the end of a short group"] },
		{ name: "unknown member of a group", args: ["test", "build", "-bz"], expectOutput: ['-z in group "-bz"'] },
		{ name: "multiple unknown flags", args: ["test", "build", "-u", "-z"], expectOutput: ["Unknown Action Flag: -u", "Unknown Action Flag: -z", "See help for modular usage."] }
	].map(row => ({
		...row,
		name: "error reports " + row.name,
		expectedExitCode: 1,
		assert({ setup }) { expect(setup).toEqual({ calls: 0 }); }
	}))
});

createRuntimeTests({
	describe: "Competing builtin entry points",
	setup(cli) {
		const selected: unknown[] = [];
		cli.hooks().onGlobals(({ runtime }) => {
			selected.push({ help: runtime.globals.core?.help, version: runtime.globals.core?.version });
		});
		return selected;
	},
	tests: [
		{ args: ["--help", "--version"], help: true, version: false },
		{ args: ["--version", "--help"], help: false, version: true }
	].map(({ args, help, version }) => ({
		name: "error treats the second selector as an action flag in " + args.join(" "),
		args,
		expectedExitCode: 1,
		expectOutput: ["Unknown Action Flag: " + args[1]],
		assert({ setup }) { expect(setup).toEqual([{ help, version }]); }
	}))
});
