import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, step 2: declaration validation (buildModules, CoreError)
// and tree indexes (ModulesManager). The parser does not walk containers
// yet (step 3): runs below only select top-level leaf modules.

createRuntimeTests({
	describe: "Sub-module tree indexes",
	cli: {
		modules: {
			library: {
				aliases: ["lib"],
				modules: {
					books: {
						aliases: ["bk"],
						options: { force: { long: "force", value: true } },
						actions: { add: { aliases: ["a"], options: { shelf: { long: "shelf", valueHint: "<S>" } } } }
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
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("config", "show", ({ snapshot }) => {
			const { moduleIndex, actionIndex, flagIndex } = snapshot.modules;
			seen.push({
				names: Object.keys(moduleIndex.byName).filter(name => name !== "help" && name !== "version").sort(),
				aliases: { ...moduleIndex.byAlias },
				actions: Object.keys(actionIndex.byModule).filter(name => name !== "help" && name !== "version").sort(),
				booksActionAliases: { ...actionIndex.byModule["library.books"]?.byAlias },
				moduleFlags: Object.keys(flagIndex.module["library.books"]?.byKey ?? {}),
				actionFlags: Object.keys(flagIndex.action["library.books"]?.["add"]?.byKey ?? {}),
				audioFlags: Object.keys(flagIndex.action["library.media.audio"]?.["__defaultAction__"]?.byKey ?? {})
			});
		});
		return seen;
	},
	tests: [{
		name: "happy indexes containers and leaves by dotted path, aliases scoped by parent",
		args: ["config", "show"],
		assert({ setup }) {
			expect(setup).toEqual([{
				names: ["config", "library", "library.books", "library.media", "library.media.audio"],
				aliases: { "lib": "library", "library.bk": "library.books", "library.media.au": "library.media.audio" },
				actions: ["config", "library.books", "library.media.audio"],
				booksActionAliases: { a: "add" },
				moduleFlags: ["--force"],
				actionFlags: ["--shelf"],
				audioFlags: ["--format"]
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
