import { expect } from "vitest";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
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
			}, { scope: "app", level: "error", events: ["testStop"] });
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
