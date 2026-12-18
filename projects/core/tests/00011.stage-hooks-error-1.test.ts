import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Stage selection errors",
	cli: { modules: { task: { options: {}, actions: { run: {} } } } },
	setup(cli) {
		const trace: string[] = [];
		cli.hooks().onGlobals(() => { trace.push("globals"); });
		cli.hooks().onModule("task", () => { trace.push("module"); });
		cli.hooks().onModuleAction("task", "run", () => { trace.push("action"); });
		return trace;
	},
	tests: [{
		name: "error stops before globals when the selected stage is unknown",
		args: ["task", "run"],
		envs: { _NODE_CLI_STAGE: "absent-stage" },
		expectedExitCode: 1,
		expectOutput: ["core.stage.missing", "absent-stage"],
		assert({ setup }) { expect(setup).toEqual([]); }
	}]
});

createRuntimeTests({
	describe: "Stage declaration errors at initialization",
	cli: { stages: { lab: { options: { lang: { env: "NODE_CLI_LANG", default: "en" } } } } },
	tests: [{
		name: "error rejects a custom stage without its env file during init",
		args: [], expectedExitCode: 1, expectOutput: ["F00302", "core.stages.missing.file"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});
