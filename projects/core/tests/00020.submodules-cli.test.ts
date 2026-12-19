import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, steps 3-4: the parser walks containers one keyword per
// level down to a leaf; the runtime module name is the leaf dotted path
// and hooks registered on that path run.

const cli = {
	modules: {
		library: {
			aliases: ["lib"],
			modules: {
				books: {
					aliases: ["bk"],
					options: { force: { long: "force", short: "f", value: true } },
					actions: {
						add: { aliases: ["a"], options: { shelf: { long: "shelf", valueHint: "<S>" } } },
						list: {}
					}
				},
				media: {
					modules: {
						audio: { aliases: ["au"], defaultAction: { __defaultAction__: { options: { format: { long: "format", valueHint: "<F>" } } } } }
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
		hooks.onModule("library.books", ({ options }) => { seen.push({ moduleHook: { ...options } }); });
		hooks.onModuleAction("library.books", "add", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("library.books", "list", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("library.media.audio", "__defaultAction__", ({ runtime }) => { seen.push(runtime.module); });
		hooks.onModuleAction("config", "show", ({ runtime }) => { seen.push(runtime.module); });
		return seen;
	},
	tests: [
		{
			name: "happy runs a second-level action with module flags, action flags and args",
			args: ["library", "books", "--force", "add", "--shelf=top", "dune.epub"],
			seen: [
				{ moduleHook: { force: true } },
				{ moduleName: "library.books", moduleOptions: { force: true }, actionName: "add", actionOptions: { shelf: "top" }, args: ["dune.epub"] }
			]
		},
		{
			name: "happy resolves aliases at every level",
			args: ["lib", "bk", "-f", "a"],
			seen: [
				{ moduleHook: { force: true } },
				{ moduleName: "library.books", moduleOptions: { force: true }, actionName: "add", actionOptions: {}, args: [] }
			]
		},
		{
			name: "happy runs a third-level default action with its flags",
			args: ["lib", "media", "au", "--format=flac"],
			seen: [
				{ moduleName: "library.media.audio", moduleOptions: {}, actionName: "__defaultAction__", actionOptions: { format: "flac" }, args: [] }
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
		hooks.onModule("library.books", () => { state.calls++; });
		hooks.onModuleAction("library.books", "add", () => { state.calls++; });
		hooks.onModuleAction("library.books", "list", () => { state.calls++; });
		hooks.onModuleAction("library.media.audio", "__defaultAction__", () => { state.calls++; });
		hooks.onModuleAction("config", "show", () => { state.calls++; });
		return state;
	},
	tests: [
		{
			name: "a container without sub-module",
			args: ["library"],
			output: ["Sub-module of module library is missing", "help library"]
		},
		{
			name: "a second-level container without sub-module",
			args: ["lib", "media"],
			output: ["Sub-module of module library.media is missing", "help library media"]
		},
		{
			name: "an unknown sub-module",
			args: ["lib", "nope", "add"],
			output: ["Unknown Sub-module: nope in module library", "help library"]
		},
		{
			name: "a flag between containers",
			args: ["lib", "--force", "bk", "add"],
			output: ["Sub-module of module library is missing"]
		},
		{
			name: "a sub-module path typed as one keyword",
			args: ["library.books", "add"],
			output: ["Unknown Module: library.books"]
		},
		{
			name: "a sub-module selected by its own key at top level",
			args: ["books", "add"],
			output: ["Unknown Module: books"]
		},
		{
			name: "a module flag of a sibling sub-module",
			args: ["lib", "media", "au", "--force"],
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
