import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, step 2: declaration validation (buildModules, CoreError)
// and tree indexes (ModulesManager). The parser does not walk containers
// yet (step 3): runs below only select top-level leaf modules.

createRuntimeTests({
	describe: "Sub-module tree indexes",
	cli: {
		modules: {
			workspaces: {
				aliases: ["ws"],
				modules: {
					exclusions: {
						aliases: ["ex"],
						options: { force: { long: "force", value: true } },
						actions: { add: { aliases: ["a"], options: { severity: { long: "severity", valueHint: "<S>" } } } }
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
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("config", "show", ({ snapshot }) => {
			const { moduleIndex, actionIndex, flagIndex } = snapshot.modules;
			seen.push({
				names: Object.keys(moduleIndex.byName).filter(name => name !== "help" && name !== "version").sort(),
				aliases: { ...moduleIndex.byAlias },
				actions: Object.keys(actionIndex.byModule).filter(name => name !== "help" && name !== "version").sort(),
				exclusionsActionAliases: { ...actionIndex.byModule["workspaces.exclusions"]?.byAlias },
				moduleFlags: Object.keys(flagIndex.module["workspaces.exclusions"]?.byKey ?? {}),
				actionFlags: Object.keys(flagIndex.action["workspaces.exclusions"]?.["add"]?.byKey ?? {}),
				gitFlags: Object.keys(flagIndex.action["workspaces.vcs.git"]?.["__defaultAction__"]?.byKey ?? {})
			});
		});
		return seen;
	},
	tests: [{
		name: "happy indexes containers and leaves by dotted path, aliases scoped by parent",
		args: ["config", "show"],
		assert({ setup }) {
			expect(setup).toEqual([{
				names: ["config", "workspaces", "workspaces.exclusions", "workspaces.vcs", "workspaces.vcs.git"],
				aliases: { "ws": "workspaces", "workspaces.ex": "workspaces.exclusions", "workspaces.vcs.g": "workspaces.vcs.git" },
				actions: ["config", "workspaces.exclusions", "workspaces.vcs.git"],
				exclusionsActionAliases: { a: "add" },
				moduleFlags: ["--force"],
				actionFlags: ["--severity"],
				gitFlags: ["--remote"]
			}]);
		}
	}]
});

const rejectsAtInit = (what: string, output: string[]) => ({
	describe: "Sub-module declaration error: " + what,
	setup() { return "initialization unexpectedly completed"; },
	tests: [{
		name: "error rejects " + what + " at initialization",
		args: [],
		expectedExitCode: 1,
		expectOutput: output,
		assert({ setup }: { setup: string | undefined }) { expect(setup).toBeUndefined(); }
	}]
});

createRuntimeTests({
	...rejectsAtInit("a fourth module level", ["F00705", "core.modules.invalid.depth", 'Module "a.b.c" cannot declare sub-modules']),
	cli: {
		modules: {
			a: { modules: { b: { modules: { c: {
				// @ts-expect-error nesting is limited to three levels
				modules: { d: { actions: { x: {} } } }
			} } } } }
		}
	}
});

createRuntimeTests({
	...rejectsAtInit("a container declaring actions", ["F00704", "core.modules.invalid.container", 'Container module "a" cannot declare "actions"']),
	cli: {
		modules: {
			// @ts-expect-error a container declares no actions
			a: { modules: { b: { actions: { x: {} } } }, actions: { y: {} } }
		}
	}
});

createRuntimeTests({
	...rejectsAtInit("a container declaring module flags", ["F00704", 'Container module "a" cannot declare "options"']),
	cli: {
		modules: {
			// @ts-expect-error a container declares no module flags
			a: { modules: { b: { actions: { x: {} } } }, options: { f: { long: "f", value: true } } }
		}
	}
});

createRuntimeTests({
	...rejectsAtInit("an empty container", ["F00704", 'Container module "a" must declare at least one sub-module']),
	cli: { modules: { a: { modules: {} } } }
});

createRuntimeTests({
	...rejectsAtInit("a global entry point on a sub-module", ["F00706", "core.modules.invalid.sub.module", 'Sub-module "a.b" cannot declare a global entry point']),
	cli: {
		modules: {
			a: { modules: { b: {
				// @ts-expect-error a global entry point stays on a top-level module
				defaultAction: { __defaultAction__: { global: { default: false, cli: { long: "b", value: true } } } }
			} } }
		}
	}
});

createRuntimeTests({
	...rejectsAtInit("a module name containing a dot", ["F00703", "core.modules.invalid.name", 'Module name "a.b" of "a.b"']),
	cli: { modules: { "a.b": { actions: { x: {} } } } }
});

createRuntimeTests({
	...rejectsAtInit("a sub-module alias containing a dot", ["F00703", 'Module alias "b.c" of "a.b"']),
	cli: { modules: { a: { modules: { b: { aliases: ["b.c"], actions: { x: {} } } } } } }
});

createRuntimeTests({
	...rejectsAtInit("a sub-module alias reusing a sibling name", ["F00707", "core.modules.duplicate.name", 'Module alias "b" of "a.c" is already used by "a.b"']),
	cli: { modules: { a: { modules: { b: { actions: { x: {} } }, c: { aliases: ["b"], actions: { x: {} } } } } } }
});

createRuntimeTests({
	...rejectsAtInit("a top-level alias reusing a top-level name", ["F00707", 'Module alias "a" of "b" is already used by "a"']),
	cli: { modules: { a: { actions: { x: {} } }, b: { aliases: ["a"], actions: { x: {} } } } }
});

createRuntimeTests({
	...rejectsAtInit("a top-level alias reusing a builtin module name", ["F00707", 'Module alias "help" of "a" is already used by "help"']),
	cli: { modules: { a: { aliases: ["help"], actions: { x: {} } } } }
});

createRuntimeTests({
	...rejectsAtInit("a custom module reusing a builtin module name", ["F00700", "core.modules.reserved.namespace", 'Module "version" is reserved']),
	cli: { modules: { version: { actions: { x: {} } } } }
});
