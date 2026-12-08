import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Single action global flag errors",
	cli: { modules: { __defaultModule__: { singleAction: { __singleAction__: {} } } } },
	setup(cli) {
		const state = { calls: 0 };
		cli.hooks().onModuleAction("__defaultModule__", "__singleAction__", () => { state.calls++; });
		return state;
	},
	tests: [{
		name: "error rejects an unknown flag before any positional",
		args: ["-x"], expectedExitCode: 1, expectOutput: ["Unknown Global Flag: -x"],
		assert({ setup }) { expect(setup?.calls).toBe(0); }
	}]
});
