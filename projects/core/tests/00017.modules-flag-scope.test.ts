import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Module and action flags are scoped to the module/action selected on the
// command line. Every flag below uses `value`, so an accepted flag is
// visible in runtime.module (a flag without value/valueHint stores nothing).

const cli = {
	modules: {
		alpha: {
			options: {
				same: { long: "same", value: "from-alpha" },
				onlyAlpha: { long: "only-alpha", value: true }
			},
			actions: {
				run: {
					options: {
						mode: { long: "mode", value: "alpha-run" },
						onlyRun: { long: "only-run", value: true }
					}
				},
				build: {
					options: {
						mode: { long: "mode", value: "alpha-build" }
					}
				}
			}
		},
		beta: {
			options: {
				same: { long: "same", value: "from-beta" }
			},
			actions: {
				run: {
					options: {
						mode: { long: "mode", value: "beta-run" }
					}
				}
			}
		},
		gamma: {
			defaultAction: {
				__defaultAction__: {
					options: {
						mode: { long: "mode", value: "gamma-default" }
					}
				}
			}
		}
	}
} as const;

createRuntimeTests({
	describe: "Module and action flags of the selected command",
	cli,
	setup(cli) {
		const seen: unknown[] = [];
		const hooks = cli.hooks();
		hooks.onModuleAction("alpha", "run", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("alpha", "build", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("beta", "run", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("gamma", "__defaultAction__", ({ runtime }) => { seen.push(runtime.module); });
		return seen;
	},
	tests: [
		{
			name: "happy keeps the module value when two modules share a flag spelling",
			args: ["alpha", "--same", "run", "--mode"],
			module: { moduleName: "alpha", moduleOptions: { same: "from-alpha" }, actionName: "run", actionOptions: { mode: "alpha-run" }, args: [] }
		},
		{
			name: "happy keeps the other module value for the same spelling",
			args: ["beta", "--same", "run", "--mode"],
			module: { moduleName: "beta", moduleOptions: { same: "from-beta" }, actionName: "run", actionOptions: { mode: "beta-run" }, args: [] }
		},
		{
			name: "happy keeps the action value when two actions of a module share a flag spelling",
			args: ["alpha", "build", "--mode"],
			module: { moduleName: "alpha", moduleOptions: {}, actionName: "build", actionOptions: { mode: "alpha-build" }, args: [] }
		},
		{
			name: "happy scopes default action flags to their module",
			args: ["gamma", "--mode"],
			module: { moduleName: "gamma", moduleOptions: {}, actionName: "__defaultAction__", actionOptions: { mode: "gamma-default" }, args: [] }
		}
	].map(row => ({
		name: row.name,
		args: row.args,
		assert({ setup }) { expect(setup).toEqual([row.module]); }
	}))
});

createRuntimeTests({
	describe: "Flags of another module or action",
	cli,
	setup(cli) {
		const state = { calls: 0 };
		const hooks = cli.hooks();
		hooks.onModuleAction("alpha", "run", () => { state.calls++; });
		hooks.onModuleAction("alpha", "build", () => { state.calls++; });
		hooks.onModuleAction("beta", "run", () => { state.calls++; });
		hooks.onModuleAction("gamma", "__defaultAction__", () => { state.calls++; });
		return state;
	},
	tests: [
		{
			name: "a module flag of another module",
			args: ["beta", "--only-alpha", "run"],
			output: "Unknown Module Flag: --only-alpha"
		},
		{
			name: "an action flag of another module",
			args: ["beta", "run", "--only-run"],
			output: "Unknown Action Flag: --only-run"
		},
		{
			name: "an action flag of a sibling action",
			args: ["alpha", "build", "--only-run"],
			output: "Unknown Action Flag: --only-run"
		},
		{
			name: "an action flag of another module on a default action",
			args: ["gamma", "--only-run"],
			output: "Unknown Action Flag: --only-run"
		},
		{
			name: "an unknown action alone, its following flags being args",
			args: ["alpha", "nope", "--only-run"],
			output: "Unknown Action: nope in module alpha"
		}
	].map(row => ({
		name: "error rejects " + row.name,
		args: row.args,
		expectedExitCode: 1,
		expectOutput: [row.output],
		assert({ setup }) { expect(setup).toEqual({ calls: 0 }); }
	}))
});
