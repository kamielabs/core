import { describe, expect, it } from "vitest";
import { CLI } from "@kamie-oss/core";

// Sub-modules, step 1: declaration and hook TYPES only.
// The runtime (builder validation, parser, hooks by dotted path) comes in
// later steps, so these checks are never executed: `pnpm typecheck` is the
// test. Each @ts-expect-error must stay an error, each plain line must stay
// valid.

function subModulesTypeChecks() {
	const cli = CLI.init({
		modules: {
			library: {
				aliases: ["lib"],
				group: "Library",
				modules: {
					books: {
						aliases: ["bk"],
						description: "Books",
						options: { force: { long: "force", value: true, __type: true } },
						actions: {
							list: {},
							add: { options: { shelf: { long: "shelf", valueHint: "<S>" } } }
						}
					},
					media: {
						modules: {
							audio: { defaultAction: { __defaultAction__: { options: { format: { long: "format", valueHint: "<F>" } } } } }
						}
					}
				}
			},
			config: { actions: { show: {} } }
		}
	});

	const hooks = cli.hooks();

	// Leaf modules are addressed by their dotted path.
	hooks.onModule("library.books", ({ options }) => {
		const force: boolean = options.force;
		void force;
	});
	hooks.onModuleAction("library.books", "add", ({ options }) => {
		void options.shelf;
	});
	hooks.onModuleAction("library.books", "list", () => { });
	hooks.onModuleAction("library.media.audio", "__defaultAction__", ({ options }) => {
		void options.format;
	});

	// Sub-module descriptions follow the declaration tree.
	hooks.onModuleAction("library.books", "list", ({ tools }) => {
		void tools.i18n.description("modules.library.modules.books.description");
		// @ts-expect-error a sub-module description key is not its dotted path
		void tools.i18n.description("modules.library.books.description");
	});

	// Top-level leaf modules keep their plain key.
	hooks.onModuleAction("config", "show", () => { });

	// @ts-expect-error a container has no module hook
	hooks.onModule("library", () => { });
	// @ts-expect-error a container has no action hook
	hooks.onModuleAction("library", "list", () => { });
	// @ts-expect-error a leaf is addressed by its full path, not its own key
	hooks.onModuleAction("books", "list", () => { });
	// @ts-expect-error an alias is not a hook key
	hooks.onModuleAction("lib.bk", "list", () => { });
	// @ts-expect-error unknown action of a sub-module
	hooks.onModuleAction("library.books", "nope", () => { });
	// @ts-expect-error a module without options has no module hook
	hooks.onModule("library.media.audio", () => { });
	hooks.onModuleAction("library.books", "add", ({ options }) => {
		// @ts-expect-error flag of the module, not of the action
		void options.force;
	});
}

function subModulesDeclarationChecks() {
	CLI.init({
		modules: {
			a: {
				modules: {
					b: {
						modules: {
							c: {
								// @ts-expect-error nesting is limited to three levels
								modules: { d: { actions: { x: {} } } }
							}
						}
					}
				}
			}
		}
	});

	CLI.init({
		modules: {
			// @ts-expect-error a container declares no actions
			a: { modules: { b: { actions: { x: {} } } }, actions: { y: {} } }
		}
	});

	CLI.init({
		modules: {
			// @ts-expect-error a container declares no module flags
			a: { modules: { b: { actions: { x: {} } } }, options: { f: { long: "f", value: true } } }
		}
	});

	CLI.init({
		modules: {
			a: {
				modules: {
					b: {
						// @ts-expect-error a global entry point stays on a top-level module
						defaultAction: { __defaultAction__: { global: { default: false, cli: { long: "b", value: true } } } }
					}
				}
			}
		}
	});
}

describe("Sub-modules declaration and hook types", () => {
	it("is checked by pnpm typecheck", () => {
		expect(typeof subModulesTypeChecks).toBe("function");
		expect(typeof subModulesDeclarationChecks).toBe("function");
	});
});
