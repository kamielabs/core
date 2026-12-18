import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

const cli = {
	globals: { g: {
		count: { env: "RC5_COUNT", default: 1 },
		level: { env: "RC5_LEVEL", default: "info", cli: [{ long: "normal", value: "info" }, { long: "debug", value: "debug" }, { long: "quiet", value: "error" }] },
		workers: { env: "RC5_WORKERS", default: 2, cli: [{ long: "one", value: 1 }, { long: "workers", valueHint: "<N>", choices: [4, 8] }] },
		dry: { env: "RC5_DRY", default: false, cli: { long: "dry", value: true } }
	} },
	modules: { task: { actions: { run: {} } } }
};

createRuntimeTests({
	describe: "Global option value errors",
	cli,
	setup(instance) {
		const trace: string[] = [];
		instance.hooks().onGlobals(() => { trace.push("globals hook"); });
		return trace;
	},
	tests: [{
		name: "error rejects an environment value outside the closed set and lists each allowed value once",
		args: ["task", "run"],
		envs: { RC5_LEVEL: "verbose" },
		expectedExitCode: 1,
		expectOutput: ['Invalid value "verbose" for global option g.level (source: env RC5_LEVEL). Allowed: info, debug, error'],
		assert({ setup }) { expect(setup).toEqual([]); }
	}, {
		name: "error rejects a CLI value outside the declared choices",
		args: ["--workers=3", "task", "run"],
		expectedExitCode: 1,
		expectOutput: ['Invalid value "3" for global option g.workers (source: cli). Allowed: 2, 1, 4, 8'],
		assert({ setup }) { expect(setup).toEqual([]); }
	}, {
		name: "error rejects a CLI value that is not a number",
		args: ["--workers=many", "task", "run"],
		expectedExitCode: 1,
		expectOutput: ['Invalid number value "many" for global option g.workers (source: cli)'],
		assert({ setup }) { expect(setup).toEqual([]); }
	}, {
		name: "error rejects an environment value that is not a boolean",
		args: ["task", "run"],
		envs: { RC5_DRY: "yes" },
		expectedExitCode: 1,
		expectOutput: ['Invalid boolean value "yes" for global option g.dry (source: env RC5_DRY)'],
		assert({ setup }) { expect(setup).toEqual([]); }
	}, {
		name: "error rejects an empty numeric environment value",
		args: ["task", "run"],
		envs: { RC5_COUNT: "" },
		expectedExitCode: 1,
		expectOutput: ['Invalid number value "" for global option g.count (source: env RC5_COUNT)'],
		assert({ setup }) { expect(setup).toEqual([]); }
	}]
});

createRuntimeTests({
	describe: "Stage option value errors",
	cli: {
		stages: { lab: { file: "rc5-lab.env", options: {
			lang: { env: "NODE_CLI_LANG", default: "en" },
			workers: { env: "RC5_STAGE_WORKERS", default: 2 }
		} } },
		modules: { task: { actions: { run: {} } } }
	},
	tests: [{
		name: "error rejects a stage option value that is not a number",
		args: ["task", "run"],
		envs: { _NODE_CLI_STAGE: "lab", RC5_STAGE_WORKERS: "two" },
		envFile: { path: "rc5-lab.env", content: "" },
		expectedExitCode: 1,
		expectOutput: ["core.stage.option.invalid.type", "option: workers", 'value: "two"', "expected: number", "source: env RC5_STAGE_WORKERS"]
	}]
});

createRuntimeTests({
	describe: "Global choices declaration errors",
	cli: {
		globals: { g: {
			workers: { env: "RC5_WORKERS", default: 2, cli: { long: "workers", valueHint: "<N>", choices: ["four"] } }
		} }
	},
	tests: [{
		name: "error rejects choices whose type differs from the default",
		args: [], expectedExitCode: 1, expectOutput: ["core.globals.invalid.choices", "g.workers", "choice: four"]
	}]
});

createRuntimeTests({
	describe: "Global choices on a preset flag",
	cli: {
		globals: { g: {
			// @ts-expect-error choices are only accepted on value flags
			dry: { env: "RC5_DRY", default: false, cli: { long: "dry", value: true, choices: [true] } }
		} }
	},
	tests: [{
		name: "error rejects choices on a preset flag",
		args: [], expectedExitCode: 1, expectOutput: ["core.globals.invalid.choices", "g.dry", "choices require a valueHint flag"]
	}]
});

createRuntimeTests({
	describe: "Global preset value declaration errors",
	cli: {
		globals: { g: {
			mode: { env: "RC5_MODE", default: false, cli: { long: "forced", value: "forced" } }
		} }
	},
	tests: [{
		name: "error rejects a preset value whose type differs from the default",
		args: [], expectedExitCode: 1, expectOutput: ["core.globals.invalid.preset", "g.mode", "value: forced", "expected: boolean"]
	}]
});

createRuntimeTests({
	describe: "Global without castable default at initialization",
	cli: {
		globals: { custom: {
			// @ts-expect-error a global default must be a string, number or boolean
			profile: { env: "RC5_PROFILE", default: undefined, cli: { long: "profile", valueHint: "<NAME>" } }
		} }
	},
	tests: [{
		name: "error rejects a global whose default is undefined",
		args: [], expectedExitCode: 1, expectOutput: ["F00602", "core.globals.invalid.default"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});

createRuntimeTests({
	describe: "Stage option without castable default at initialization",
	cli: {
		stages: { dev: { options: {
			// @ts-expect-error a stage option default must be a string, number or boolean
			trace: { env: "RC5_TRACE", default: undefined }
		} } }
	},
	tests: [{
		name: "error rejects a stage option whose default is undefined",
		args: [], expectedExitCode: 1, expectOutput: ["F00304", "core.stages.invalid.default"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});
