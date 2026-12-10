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
