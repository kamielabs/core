import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Integration Errors Tests",
	cli: { modules: { sample: { actions: { run: {} } } } },
	tests: [{
		name: "error reports a declared action with no registered hook",
		args: ["sample", "run"],
		expectedExitCode: 1,
		expectOutput: ["hook for module/action sample/run doesn't exist"]
	}]
});
