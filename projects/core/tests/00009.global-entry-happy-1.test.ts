import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Declarative module entry points",
	cli: {
		modules: { report: { defaultAction: { __defaultAction__: {
			global: { env: "_RC5_REPORT", default: false, cli: { long: "report", short: "R", value: true } },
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
