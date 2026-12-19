import { describe, expect, it } from "vitest";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import { createRuntimeTests } from "./lib/createRuntimeTest";
import { captureOutput, loadCLI, ProcessExitError, withArgsAndEnv } from "./lib/helpers";

// Errors raised from every hook phase, in hook order:
// stage -> globals -> module -> before action -> action -> after action.
// - a terminal Core event (tools.signal.throw) is dispatched, exits with
//   code 1 and stops the flow: no later hook runs;
// - a plain JS error is not handled by Core: cli.run() rejects with the same
//   error object, no later hook runs, nothing is printed by Core.

const phases = ["stage", "globals", "module", "before", "action", "after"] as const;
type Phase = typeof phases[number];

const declaration = {
	events: {
		rc7Stop: {
			name: "rc7.stop", kind: CoreEventKind.signal, level: CoreLevel.error,
			phase: CoreEventPhase.runtime, scope: CoreEventScope.app
		}
	},
	modules: { task: { options: { alpha: { long: "alpha", value: true } }, actions: { run: {} } } }
} as const;

const until = (phase: Phase) => phases.slice(0, phases.indexOf(phase) + 1);

type CoreModule = Awaited<ReturnType<typeof loadCLI>>;
const initCli = (CLI: CoreModule["CLI"]) => CLI.init(declaration);

function registerHooks(
	cli: ReturnType<typeof initCli>,
	failing: Phase,
	fail: (coreThrow: () => never) => void
): Phase[] {
	const trace: Phase[] = [];
	const step = (phase: Phase, coreThrow: () => never) => {
		trace.push(phase);
		if (phase === failing) fail(coreThrow);
	};
	const hooks = cli.hooks();
	hooks.onBuiltinStage("default", ({ tools }) => step("stage", () => tools.signal.throw("rc7Stop")));
	hooks.onGlobals(({ tools }) => step("globals", () => tools.signal.throw("rc7Stop")));
	hooks.onModule("task", ({ tools }) => step("module", () => tools.signal.throw("rc7Stop")));
	hooks.onBeforeAction(({ tools }) => step("before", () => tools.signal.throw("rc7Stop")));
	hooks.onModuleAction("task", "run", ({ tools }) => step("action", () => tools.signal.throw("rc7Stop")));
	hooks.onAfterAction(({ tools }) => step("after", () => tools.signal.throw("rc7Stop")));
	return trace;
}

for (const phase of phases) {
	createRuntimeTests({
		describe: "Terminal Core event from the " + phase + " hook",
		cli: declaration,
		setup(cli) {
			return registerHooks(cli, phase, coreThrow => coreThrow());
		},
		tests: [{
			name: "error dispatches the terminal event and stops after the " + phase + " hook",
			args: ["task", "run"],
			expectedExitCode: 1,
			assert({ setup, calls }) {
				expect(setup).toEqual(until(phase));
				expect(calls.filter(call => call.content.includes("rc7.stop")).map(call => call.method)).toEqual(["error"]);
			}
		}]
	});
}

describe("Plain JS error from a hook", () => {
	it.each(phases)("error rethrows the same error unchanged from the %s hook and stops there", async phase => {
		const capture = captureOutput();
		const error = new Error("rc7 failure in " + phase);
		let trace: Phase[] = [];
		try {
			const run = withArgsAndEnv(["task", "run"], undefined, async () => {
				const { CLI } = await loadCLI();
				const cli = initCli(CLI);
				trace = registerHooks(cli, phase, () => { throw error; });
				await cli.run();
			});
			await expect(run).rejects.toBe(error);
			await expect(run).rejects.not.toBeInstanceOf(ProcessExitError);
			expect(trace).toEqual(until(phase));
			expect(capture.calls.filter(call => call.content.includes("rc7 failure"))).toEqual([]);
		} finally {
			capture.restore();
		}
	});
});
