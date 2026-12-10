import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Module global declaration errors at initialization",
	cli: {
		modules: { report: { defaultAction: { __defaultAction__: {
			global: {
				// @ts-expect-error a module global must not declare an environment variable
				env: "RC5_REPORT",
				default: false,
				cli: { long: "report", value: true }
			}
		} } } }
	},
	tests: [{
		name: "error rejects an environment variable on a module global",
		args: [], expectedExitCode: 1, expectOutput: ["F00701", "CORE_MODULES_GLOBAL_ENV_FORBIDDEN"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});

createRuntimeTests({
	describe: "Module global without CLI flag at initialization",
	cli: {
		modules: { report: { defaultAction: { __defaultAction__: {
			// @ts-expect-error a module global must declare its CLI flag
			global: { default: false }
		} } } }
	},
	tests: [{
		name: "error rejects a module global without CLI flag",
		args: [], expectedExitCode: 1, expectOutput: ["F00702", "CORE_MODULES_GLOBAL_MISSING_CLI"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});

createRuntimeTests({
	describe: "Developer global without environment variable at initialization",
	cli: {
		globals: { custom: {
			// @ts-expect-error a developer global keeps a mandatory environment variable
			profile: { default: "dev", cli: { long: "profile", valueHint: "<NAME>" } }
		} }
	},
	tests: [{
		name: "error rejects a developer global without environment variable",
		args: [], expectedExitCode: 1, expectOutput: ["F00501", "CORE_GLOBALS_MISSING_ENV"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});
