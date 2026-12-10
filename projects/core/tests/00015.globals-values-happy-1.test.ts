import { expect, expectTypeOf } from "vitest";
import { CLI } from "@kamie-oss/core";
import { createRuntimeTests } from "./lib/createRuntimeTest";

const cli = {
	globals: { g: {
		count: { env: "RC5_COUNT", default: 1 },
		path: { env: "RC5_PATH", default: "./" },
		level: { env: "RC5_LEVEL", default: "info", cli: [{ long: "debug", value: "debug" }, { long: "quiet", value: "error" }] },
		workers: { env: "RC5_WORKERS", default: 2, cli: [{ long: "one", value: 1 }, { long: "workers", valueHint: "<N>", choices: [4, 8] }] },
		name: { env: "RC5_NAME", default: "dev", cli: [{ long: "prod", value: "prod" }, { long: "name", valueHint: "<NAME>" }] },
		dry: { env: "RC5_DRY", default: false, cli: { long: "dry", value: true } }
	} },
	modules: { task: { actions: { run: {} } } }
};

createRuntimeTests({
	describe: "Global option values from environment and CLI",
	cli,
	setup(instance) {
		const seen: unknown[] = [];
		instance.hooks().onGlobals(({ options }) => {
			seen.push({ ...options.g });
		});
		instance.hooks().onModuleAction("task", "run", () => { seen.push("action"); });
		return seen;
	},
	tests: [{
		name: "happy casts environment values and keeps string case",
		args: ["task", "run"],
		envs: { RC5_COUNT: "12", RC5_PATH: "/Home/Mixed Case", RC5_LEVEL: "debug", RC5_WORKERS: "8", RC5_DRY: "TRUE" },
		assert({ setup }) {
			expect(setup).toEqual([{ count: 12, path: "/Home/Mixed Case", level: "debug", workers: 8, name: "dev", dry: true }, "action"]);
		}
	}, {
		name: "happy accepts preset flags, choices and open value flags from the CLI",
		args: ["--quiet", "--workers=4", "--name=Feature X", "--dry", "task", "run"],
		assert({ setup }) {
			expect(setup).toEqual([{ count: 1, path: "./", level: "error", workers: 4, name: "Feature X", dry: true }, "action"]);
		}
	}]
});

// Compile-time contract of resolved global types, never executed.
// Declarations are inline so CLI.init infers their literal types.
export function globalValueTypesContract(): void {
	const typed = CLI.init({
		globals: { g: {
			count: { env: "RC5_COUNT", default: 1 },
			level: { env: "RC5_LEVEL", default: "info", cli: [{ long: "debug", value: "debug" }, { long: "quiet", value: "error" }] },
			workers: { env: "RC5_WORKERS", default: 2, cli: [{ long: "one", value: 1 }, { long: "workers", valueHint: "<N>", choices: [4, 8] }] },
			name: { env: "RC5_NAME", default: "dev", cli: [{ long: "prod", value: "prod" }, { long: "name", valueHint: "<NAME>" }] },
			dry: { env: "RC5_DRY", default: false, cli: { long: "dry", value: true } }
		} }
	});
	typed.hooks().onGlobals(({ options }) => {
		expectTypeOf(options.g.count).toEqualTypeOf<number>();
		expectTypeOf(options.g.level).toEqualTypeOf<"info" | "debug" | "error">();
		expectTypeOf(options.g.workers).toEqualTypeOf<2 | 1 | 4 | 8>();
		expectTypeOf(options.g.name).toEqualTypeOf<string>();
		expectTypeOf(options.g.dry).toEqualTypeOf<boolean>();
	});
}

createRuntimeTests({
	describe: "Invalid global values in the stage file",
	cli: {
		stages: { lab: { file: "rc5-file-globals.env", options: { lang: { env: "NODE_CLI_LANG", default: "en" } } } },
		globals: { g: {
			count: { env: "RC5_COUNT", default: 1 },
			level: { env: "RC5_LEVEL", default: "info", cli: [{ long: "debug", value: "debug" }] },
			dry: { env: "RC5_DRY", default: false }
		} },
		modules: { task: { actions: { run: {} } } }
	},
	setup(instance) {
		const seen: unknown[] = [];
		instance.hooks().onGlobals(({ options }) => { seen.push(options.g); });
		instance.hooks().onModuleAction("task", "run", () => { seen.push("action"); });
		return seen;
	},
	tests: [{
		name: "happy warns, ignores invalid stage file values and keeps running",
		args: ["task", "run"],
		envs: { _NODE_CLI_STAGE: "lab" },
		envFile: { path: "rc5-file-globals.env", content: "RC5_LEVEL=verbose\nRC5_DRY=yes\nRC5_COUNT=7\n" },
		expectOutput: [
			'Ignored invalid value "verbose" for global option g.level (source: stage file rc5-file-globals.env). Allowed: info, debug',
			'Ignored invalid boolean value "yes" for global option g.dry (source: stage file rc5-file-globals.env)'
		],
		assert({ setup, calls }) {
			expect(setup).toEqual([{ count: 7, level: "info", dry: false }, "action"]);
			expect(calls.filter(call => call.content.includes("Ignored invalid")).map(call => call.method))
				.toEqual(["warn", "warn"]);
		}
	}, {
		name: "happy reports an invalid stage file value even when the environment overrides it",
		args: ["task", "run"],
		envs: { _NODE_CLI_STAGE: "lab", RC5_LEVEL: "debug" },
		envFile: { path: "rc5-file-globals.env", content: "RC5_LEVEL=verbose\n" },
		expectOutput: ['Ignored invalid value "verbose" for global option g.level (source: stage file rc5-file-globals.env)'],
		assert({ setup }) {
			expect(setup).toEqual([{ count: 1, level: "debug", dry: false }, "action"]);
		}
	}]
});

createRuntimeTests({
	describe: "Invalid stage option values in the stage file",
	cli: {
		stages: { lab: { file: "rc5-file-stage.env", options: {
			lang: { env: "NODE_CLI_LANG", default: "en" },
			workers: { env: "RC5_STAGE_WORKERS", default: 2 }
		} } },
		modules: { task: { actions: { run: {} } } }
	},
	setup(instance) {
		const seen: unknown[] = [];
		instance.hooks().onModuleAction("task", "run", ({ runtime }) => { seen.push(runtime.stage.options); });
		return seen;
	},
	tests: [{
		name: "happy warns, ignores an invalid stage file option and keeps running",
		args: ["task", "run"],
		envs: { _NODE_CLI_STAGE: "lab" },
		envFile: { path: "rc5-file-stage.env", content: "RC5_STAGE_WORKERS=two\n" },
		expectOutput: ["core.stage.option.invalid.file.type", "option: workers", 'value: "two"', "expected: number", "source: stage file rc5-file-stage.env"],
		assert({ setup, calls }) {
			expect(setup).toEqual([{ lang: "en", workers: 2 }]);
			expect(calls.filter(call => call.content.includes("core.stage.option.invalid.file.type")).map(call => call.method))
				.toEqual(["warn"]);
		}
	}]
});
