import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";
import { describe, expect, it, vi } from "vitest";
import { captureOutput, loadCLI, withArgsAndEnv } from "./lib/helpers";

describe("Stage option sources", () => {
	it.each([
		{ source: "declaration", file: "", env: undefined, expected: 2 },
		{ source: "stage file", file: "RC5_WORKERS=4", env: undefined, expected: 4 },
		{ source: "process environment", file: "RC5_WORKERS=4", env: "8", expected: 8 }
	])("happy reads the numeric option from the $source", async row => {
		const dir = mkdtempSync(join(tmpdir(), "rc5-stage-"));
		const file = join(dir, "stage.env");
		const capture = captureOutput();
		try {
			writeFileSync(file, row.file);
			vi.stubEnv("RC5_WORKERS", row.env);
			await withArgsAndEnv(["task", "run"], { _NODE_CLI_STAGE: "lab", NODE_CLI_LANG: "en" }, async () => {
				const { CLI } = await loadCLI();
				const cli = CLI.init({
					stages: { lab: { file, options: {
						lang: { env: "NODE_CLI_LANG", default: "en" },
						workers: { env: "RC5_WORKERS", default: 2 }
					} } },
					modules: { task: { actions: { run: {} } } }
				});
				const observed: unknown[] = [];
				cli.hooks().onBuiltinStage("default", () => { observed.push("wrong stage"); });
				cli.hooks().onCustomStage("lab", ({ runtime, options }) => {
					observed.push([runtime.stage.name, runtime.stage.file, options.workers]);
				});
				cli.hooks().onModuleAction("task", "run", ({ runtime }) => {
					observed.push(runtime.stage.options.workers);
				});
				await cli.run();
				expect(observed).toEqual([["lab", file, row.expected], row.expected]);
			});
		} finally {
			vi.unstubAllEnvs();
			capture.restore();
			rmSync(dir, { recursive: true, force: true });
		}
	});
});

it("happy awaits the selected hooks and preserves the original parser arguments", async () => {
	const capture = captureOutput();
	const dir = mkdtempSync(join(tmpdir(), "rc5-builtin-"));
	try {
		const file = join(dir, "default.env");
		writeFileSync(file, "RC5_HOOK_MARKER=from-file");
		vi.stubEnv("RC5_HOOK_MARKER", undefined);
		await withArgsAndEnv(["task", "run", "original"], { _NODE_CLI_STAGE: "default" }, async () => {
			const { CLI } = await loadCLI();
			const cli = CLI.init({
				stages: { default: { options: { marker: { env: "RC5_HOOK_MARKER", default: "unset" } } } },
				modules: {
					task: { options: {}, actions: { run: {}, unused: {} } },
					other: { options: {}, actions: { run: {} } }
				}
			});
			const trace: unknown[] = [];
			const hooks = cli.hooks();
			hooks.setBuiltinStageDefaults({ file });
			hooks.onBuiltinStage("default", async ({ runtime }) => {
				await setImmediate();
				trace.push(["stage", runtime.stage.file, runtime.stage.options.marker]);
			});
			hooks.onGlobals(() => { trace.push("globals"); });
			hooks.onModule("other", () => { trace.push("wrong module"); });
			hooks.onModule("task", ({ runtime }) => {
				trace.push("module");
				runtime.module.args.push("added");
			});
			hooks.onBeforeAction(() => { trace.push("before"); });
			hooks.onModuleAction("task", "unused", () => { trace.push("wrong action"); });
			hooks.onModuleAction("task", "run", async ({ args, runtime }) => {
				await setImmediate();
				trace.push(["action", args, runtime.parser.context.args]);
			});
			hooks.onAfterAction(() => { trace.push("after"); });
			await cli.run();
			expect(trace).toEqual([
				["stage", file, "from-file"], "globals", "module", "before",
				["action", ["original", "added"], ["original"]], "after"
			]);
		});
	} finally {
		vi.unstubAllEnvs();
		capture.restore();
		rmSync(dir, { recursive: true, force: true });
	}
});

it("happy resolves the stage from _NODE_CLI_STAGE without exposing it in bootstrap envs", async () => {
	const capture = captureOutput();
	const dir = mkdtempSync(join(tmpdir(), "rc5-stage-env-"));
	try {
		const file = join(dir, "lab.env");
		writeFileSync(file, "");
		await withArgsAndEnv(["task", "run"], { _NODE_CLI_STAGE: "lab", NODE_CLI_LANG: "en", RC5_BOOTSTRAP_MARKER: "kept" }, async () => {
			const { CLI } = await loadCLI();
			const cli = CLI.init({
				stages: { lab: { file, options: { lang: { env: "NODE_CLI_LANG", default: "en" } } } },
				modules: { task: { actions: { run: {} } } }
			});
			const observed: unknown[] = [];
			cli.hooks().onModuleAction("task", "run", ({ runtime }) => {
				observed.push(
					runtime.stage.name,
					Object.hasOwn(runtime.bootstrap.envs, "_NODE_CLI_STAGE"),
					runtime.bootstrap.envs.RC5_BOOTSTRAP_MARKER
				);
			});
			await cli.run();
			expect(observed).toEqual(["lab", false, "kept"]);
			expect(process.env._NODE_CLI_STAGE).toBe("lab");
		});
	} finally {
		capture.restore();
		rmSync(dir, { recursive: true, force: true });
	}
});
