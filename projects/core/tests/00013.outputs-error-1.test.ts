import { expect, expectTypeOf } from "vitest";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import type { OutputListenerLevel } from "@kamie-oss/core";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Terminal event dispatch",
	cli: {
		events: { testStop: { name: "test.stop", kind: CoreEventKind.signal, level: CoreLevel.error,
			phase: CoreEventPhase.runtime, scope: CoreEventScope.core } },
		modules: { logger: { actions: { fail: {} } } }
	},
	setup(cli) {
		const trace: string[] = [];
		cli.hooks().onModuleAction("logger", "fail", async ({ tools }) => {
			await tools.outputs.set(event => {
				if ("kind" in event) trace.push(event.name);
				return "rc5-terminal";
			}, { scope: "app", events: ["testStop"] });
			trace.push("action");
			tools.signal.throw("testStop");
			trace.push("after throw");
		});
		cli.hooks().onAfterAction(() => { trace.push("after action"); });
		return trace;
	},
	tests: [{
		name: "error dispatches the terminal signal once and interrupts the action",
		args: ["logger", "fail"], expectedExitCode: 1,
		assert({ setup, calls }) {
			expect(setup).toEqual(["action", "test.stop"]);
			expect(calls.filter(call => call.content === "rc5-terminal"))
				.toEqual([{ method: "error", content: "rc5-terminal" }]);
		}
	}]
});

// Public listener level contract (compile-time only).
expectTypeOf<OutputListenerLevel>().toEqualTypeOf<"trace" | "debug" | "info">();

createRuntimeTests({
	describe: "Listener level above info from a hook",
	cli: { modules: { logger: { actions: { strict: {} } } } },
	setup(cli) {
		const trace: string[] = [];
		cli.hooks().onModuleAction("logger", "strict", async ({ tools }) => {
			// @ts-expect-error a listener level is at most info
			await tools.outputs.set(() => undefined, { level: "warning" });
			trace.push("after set");
		});
		return trace;
	},
	tests: [{
		name: "error rejects a runtime listener level above info",
		args: ["logger", "strict"], expectedExitCode: 1,
		expectOutput: ["F00106", "CORE_CHANNELS_INVALID_LISTENER_LEVEL"],
		assert({ setup }) { expect(setup).toEqual([]); }
	}]
});

createRuntimeTests({
	describe: "Console level above info in CLI settings",
	cli: {
		// @ts-expect-error the console level is at most info
		settings: { console: { level: "error" } }
	},
	tests: [{
		name: "error rejects a CoreConsole level above info at initialization",
		args: [], expectedExitCode: 1,
		expectOutput: ["F00106", "CORE_CHANNELS_INVALID_LISTENER_LEVEL"],
		assert({ setup }) { expect(setup).toBeUndefined(); }
	}],
	setup() { return "initialization unexpectedly completed"; }
});
