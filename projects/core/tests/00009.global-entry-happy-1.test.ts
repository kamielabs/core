import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Declarative module entry points",
	cli: {
		modules: { report: { defaultAction: { __defaultAction__: {
			global: { default: false, cli: { long: "report", short: "R", value: true } },
			options: { format: { long: "format", valueHint: "FORMAT" } }
		} } } }
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("report", "__defaultAction__", ({ runtime }) => { seen.push(runtime.module); });
		return seen;
	},
	tests: ["report", "--report", "-R"].map(entry => ({
		name: `happy selects report through ${entry}`,
		args: [entry, "--format=json", "input"],
		assert({ setup }) {
			expect(setup).toEqual([{
				moduleName: "report", actionName: "__defaultAction__", moduleOptions: {},
				actionOptions: { format: "json" }, args: ["input"]
			}]);
		}
	}))
});

createRuntimeTests({
	describe: "Builtin Version entry points",
	cli: { meta: { version: "3.2.1" } },
	tests: ["version", "--version", "-v"].map(entry => ({
		name: `happy renders the CLI version through ${entry}`,
		args: [entry],
		expectOutput: ["Version: 3.2.1"]
	}))
});

createRuntimeTests({
	describe: "Builtin module globals ignore the environment",
	cli: {
		modules: { report: { defaultAction: { __defaultAction__: {
			global: { default: false, cli: { long: "report", short: "R", value: true } }
		} } } }
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("report", "__defaultAction__", ({ runtime }) => {
			seen.push(runtime.module.moduleName, runtime.globals.core?.help, runtime.globals.core?.version);
		});
		return seen;
	},
	tests: [{
		name: "happy runs the selected module when _NODE_CLI_HELP and _NODE_CLI_VERSION are set",
		args: ["report"],
		envs: { _NODE_CLI_HELP: "true", _NODE_CLI_VERSION: "true" },
		assert({ setup }) {
			expect(setup).toEqual(["report", false, false]);
		}
	}]
});
