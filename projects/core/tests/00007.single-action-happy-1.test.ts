import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Single action routing",
	cli: {
		meta: { version: "3.2.1" },
		globals: { custom: { profile: {
			env: "RC5_TEST_PROFILE", default: "base",
			cli: { long: "profile", valueHint: "NAME" }
		} } },
		modules: { __defaultModule__: { singleAction: { __singleAction__: {} } } }
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("__defaultModule__", "__singleAction__", ({ runtime }) => {
			seen.push([runtime.globals.custom?.profile, runtime.module]);
		});
		return seen;
	},
	tests: [
		...[
			{ label: "empty argv", args: [], positional: [], profile: "base" },
			{ label: "raw arguments", args: ["file", "-x", "--help", "a b", ""], positional: ["file", "-x", "--help", "a b", ""], profile: "base" },
			{ label: "leading separator", args: ["--", "-x", "--help"], positional: ["-x", "--help"], profile: "base" },
			{ label: "ordinary global", args: ["--profile=dev", "file"], positional: ["file"], profile: "dev" }
		].map(row => ({
			name: "happy handles " + row.label,
			args: row.args,
			envs: { RC5_TEST_PROFILE: "base" },
			assert({ setup }: { setup: unknown }) {
				expect(setup).toEqual([[row.profile, {
					moduleName: "__defaultModule__", actionName: "__singleAction__",
					moduleOptions: {}, actionOptions: {}, args: row.positional
				}]]);
			}
		})),
		{
			name: "happy selects Version before the single action",
			args: ["--version"],
			expectOutput: ["Version: 3.2.1"],
			assert({ setup }) { expect(setup).toEqual([]); }
		}
	]
});
