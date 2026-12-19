import { describe, expect, it } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";
import { captureOutput, loadCLI, ProcessExitError, withArgsAndEnv } from "./lib/helpers";

// Hook contract as it behaves in v0.1.0-rc.7. Rows citing a known issue pin
// a behaviour kept on purpose for v0.1.0: changing it must update the row.

const cli = {
	globals: { custom: { profile: { env: "RC7_PROFILE", default: "base" } } },
	modules: { task: { options: { alpha: { long: "alpha", value: true } }, actions: { run: {}, other: {} } } }
};

createRuntimeTests({
	describe: "Hook drafts passed by reference",
	cli,
	setup(instance) {
		const seen: unknown[] = [];
		const hooks = instance.hooks();
		// known_issues/0005 §1: the globals draft is mutable at runtime (typed readonly).
		hooks.onGlobals(({ options }) => { seen.push(Reflect.set(options.custom, "profile", "from-hook")); });
		// The module draft is mutable too: options and args reach the action.
		hooks.onModule("task", ({ runtime }) => {
			seen.push(Reflect.set(runtime.module.moduleOptions, "alpha", true));
			runtime.module.args.push("from-hook");
		});
		hooks.onModuleAction("task", "run", ({ runtime, args }) => {
			seen.push(runtime.globals.custom?.profile, runtime.module.moduleOptions, args);
			// The action context is frozen.
			seen.push(Reflect.set(runtime.module.args, 0, "changed"), Object.isFrozen(runtime.globals));
		});
		return seen;
	},
	tests: [{
		name: "happy keeps globals and module hook changes in the resolved runtime, action context frozen",
		args: ["task", "run"],
		assert({ setup }) {
			expect(setup).toEqual([true, true, "from-hook", { alpha: true }, ["from-hook"], false, true]);
		}
	}]
});

createRuntimeTests({
	describe: "Hook registration",
	cli,
	setup(instance) {
		const trace: string[] = [];
		const hooks = instance.hooks();
		// known_issues/0006 §4: a second registration silently replaces the first one.
		hooks.onModuleAction("task", "run", () => { trace.push("first action hook"); });
		hooks.onModuleAction("task", "run", () => {
			trace.push("second action hook");
			// known_issues/0006 §5: a hook registered during the run is used by the same run.
			hooks.onAfterAction(() => { trace.push("after hook registered during the action"); });
		});
		return trace;
	},
	tests: [{
		name: "happy runs the last registered hook and a hook registered during the run",
		args: ["task", "run"],
		assert({ setup }) {
			expect(setup).toEqual(["second action hook", "after hook registered during the action"]);
		}
	}]
});

describe("Second run of the same CLI instance", () => {
	// known_issues/0006 §5: no guard; the second run fails while initializing again.
	it("error fails the second cli.run() with a fatal stage declaration error", async () => {
		const capture = captureOutput();
		const trace: string[] = [];
		try {
			await withArgsAndEnv(["task", "run"], undefined, async () => {
				const { CLI } = await loadCLI();
				const instance = CLI.init(cli);
				instance.hooks().onModuleAction("task", "run", () => { trace.push("action"); });
				await instance.run();
				await expect(instance.run()).rejects.toBeInstanceOf(ProcessExitError);
			});
			expect(trace).toEqual(["action"]);
			expect(capture.getOutput()).toContain("core.stage.duplicate.env");
		} finally {
			capture.restore();
		}
	});
});
