import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Integration Happy Tests",
	cli: {
		modules: {
			test: {
				actions: {
					run: {}
				}
			}
		}
	},
	setup(cli) {
		const state = {
			called: false
		};
		cli.hooks().onModuleAction("test", "run", async () => {
			state.called = true;
		});
		return state

	},
	tests: [
		{
			name: "happy executes module action",
			args: ["test", "run"],
			assert: ({ setup }) => {
				expect(setup?.called).toBe(true)
			}
		}
	]
});

const profile = {
	env: "RC5_TEST_PROFILE",
	default: "base",
	cli: { long: "profile", valueHint: "NAME" }
};

const paths = [
	{
		name: "happy separates global, module and action options",
		args: ["--profile=dev", "project", "--root=/tmp", "build", "--target=web", "src", "out"],
		profile: "dev", moduleOptions: { root: "/tmp" }, actionOptions: { target: "web" }, positional: ["src", "out"]
	},
	{
		name: "happy resolves aliases and preserves equals inside values",
		args: ["proj", "-r=/tmp", "compile", "--platform=a=b"],
		profile: "base", moduleOptions: { root: "/tmp" }, actionOptions: { target: "a=b" }, positional: []
	},
	{
		name: "happy parses a short group ending with a value",
		args: ["project", "build", "-abt=web"],
		profile: "base", moduleOptions: {}, actionOptions: { alpha: true, beta: true, target: "web" }, positional: []
	},
	{
		name: "happy passes tokens after the separator verbatim",
		args: ["project", "build", "--", "-x", "--target=web"],
		profile: "base", moduleOptions: {}, actionOptions: {}, positional: ["-x", "--target=web"]
	},
	{
		name: "happy stops parsing flags at the first positional argument",
		args: ["project", "build", "src", "--target=web", ""],
		profile: "base", moduleOptions: {}, actionOptions: {}, positional: ["src", "--target=web", ""]
	}
];

createRuntimeTests({
	describe: "CLI arguments through the action hook",
	cli: {
		globals: { custom: { profile } },
		modules: {
			project: {
				aliases: ["proj"],
				options: { root: { long: "root", short: "r", valueHint: "PATH" } },
				actions: {
					build: {
						aliases: ["compile"],
						options: {
							target: { long: "target", short: "t", aliases: ["platform"], valueHint: "NAME" },
							alpha: { long: "alpha", short: "a", value: true },
							beta: { long: "beta", short: "b", value: true }
						}
					}
				}
			}
		}
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("project", "build", ({ runtime }) => {
			seen.push({ profile: runtime.globals.custom?.profile, ...runtime.module });
		});
		return seen;
	},
	tests: paths.map(row => ({
		name: row.name,
		args: row.args,
		envs: { RC5_TEST_PROFILE: "base" },
		assert({ setup }) {
			expect(setup).toEqual([{
				profile: row.profile, moduleName: "project", moduleOptions: row.moduleOptions,
				actionName: "build", actionOptions: row.actionOptions, args: row.positional
			}]);
		}
	}))
});
