import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, steps 3-4: the parser walks containers one keyword per
// level down to a leaf; the runtime module name is the leaf dotted path
// and hooks registered on that path run.

const cli = {
	modules: {
		workspaces: {
			aliases: ["ws"],
			modules: {
				exclusions: {
					aliases: ["ex"],
					options: { force: { long: "force", short: "f", value: true } },
					actions: {
						add: { aliases: ["a"], options: { severity: { long: "severity", valueHint: "<S>" } } },
						list: {}
					}
				},
				vcs: {
					modules: {
						git: { aliases: ["g"], defaultAction: { __defaultAction__: { options: { remote: { long: "remote", valueHint: "<R>" } } } } }
					}
				}
			}
		},
		config: { actions: { show: {} } }
	}
};

createRuntimeTests({
	describe: "Sub-module command lines",
	cli,
	setup(cli) {
		const seen: unknown[] = [];
		const hooks = cli.hooks();
		hooks.onModule("workspaces.exclusions", ({ options }) => { seen.push({ moduleHook: { ...options } }); });
		hooks.onModuleAction("workspaces.exclusions", "add", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("workspaces.exclusions", "list", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("workspaces.vcs.git", "__defaultAction__", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("config", "show", ({ runtime }) => { seen.push(runtime.module); });
		return seen;
	},
	tests: [
		{
			name: "happy runs a second-level action with module flags, action flags and args",
			args: ["workspaces", "exclusions", "--force", "add", "--severity=warning", "node_modules"],
			seen: [
				{ moduleHook: { force: true } },
				{ moduleName: "workspaces.exclusions", moduleOptions: { force: true }, actionName: "add", actionOptions: { severity: "warning" }, args: ["node_modules"] }
			]
		},
		{
			name: "happy resolves aliases at every level",
			args: ["ws", "ex", "-f", "a"],
			seen: [
				{ moduleHook: { force: true } },
				{ moduleName: "workspaces.exclusions", moduleOptions: { force: true }, actionName: "add", actionOptions: {}, args: [] }
			]
		},
		{
			name: "happy runs a third-level default action with its flags",
			args: ["ws", "vcs", "g", "--remote=origin"],
			seen: [
				{ moduleName: "workspaces.vcs.git", moduleOptions: {}, actionName: "__defaultAction__", actionOptions: { remote: "origin" }, args: [] }
			]
		},
		{
			name: "happy keeps top-level modules unchanged next to containers",
			args: ["config", "show"],
			seen: [
				{ moduleName: "config", moduleOptions: {}, actionName: "show", actionOptions: {}, args: [] }
			]
		}
	].map(row => ({
		name: row.name,
		args: row.args,
		assert({ setup }) { expect(setup).toEqual(row.seen); }
	}))
});

createRuntimeTests({
	describe: "Invalid sub-module command lines",
	cli,
	setup(cli) {
		const state = { calls: 0 };
		const hooks = cli.hooks();
		hooks.onModule("workspaces.exclusions", () => { state.calls++; });
		hooks.onModuleAction("workspaces.exclusions", "add", () => { state.calls++; });
		hooks.onModuleAction("workspaces.exclusions", "list", () => { state.calls++; });
		hooks.onModuleAction("workspaces.vcs.git", "__defaultAction__", () => { state.calls++; });
		hooks.onModuleAction("config", "show", () => { state.calls++; });
		return state;
	},
	tests: [
		{
			name: "a container without sub-module",
			args: ["workspaces"],
			output: ["Sub-module of module workspaces is missing", "help workspaces"]
		},
		{
			name: "a second-level container without sub-module",
			args: ["ws", "vcs"],
			output: ["Sub-module of module workspaces.vcs is missing", "help workspaces.vcs"]
		},
		{
			name: "an unknown sub-module",
			args: ["ws", "nope", "add"],
			output: ["Unknown Sub-module: nope in module workspaces", "help workspaces"]
		},
		{
			name: "a flag between containers",
			args: ["ws", "--force", "ex", "add"],
			output: ["Sub-module of module workspaces is missing"]
		},
		{
			name: "a sub-module path typed as one keyword",
			args: ["workspaces.exclusions", "add"],
			output: ["Unknown Module: workspaces.exclusions"]
		},
		{
			name: "a sub-module selected by its own key at top level",
			args: ["exclusions", "add"],
			output: ["Unknown Module: exclusions"]
		},
		{
			name: "a module flag of a sibling sub-module",
			args: ["ws", "vcs", "g", "--force"],
			output: ["Unknown Action Flag: --force"]
		}
	].map(row => ({
		name: "error rejects " + row.name,
		args: row.args,
		expectedExitCode: 1,
		expectOutput: row.output,
		assert({ setup }) { expect(setup).toEqual({ calls: 0 }); }
	}))
});
