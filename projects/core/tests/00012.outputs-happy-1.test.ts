import { expect } from "vitest";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Output routing through action tools",
	cli: {
		channels: { audit: {}, file: {} },
		modules: { output: { actions: { route: {}, levels: {}, replace: {} } } }
	},
	setup(cli) {
		const seen: string[] = [];
		cli.hooks().onModuleAction("output", "route", async ({ tools }) => {
			for (const channel of ["default", "audit", "file"] as const) {
				await tools.outputs.set(content => {
					if (!("kind" in content)) seen.push(channel + "/" + content.content);
					return undefined;
				}, { channel });
			}
			await tools.console.info("broadcast");
			await tools.console.info("one", { channel: "audit" });
			await tools.console.info("two", { channel: ["default", "file"] });
			await tools.console.info("empty", { channel: [] });
		});
		cli.hooks().onModuleAction("output", "levels", async ({ tools }) => {
			await tools.outputs.set(content => "kind" in content ? undefined : content.content);
			for (const level of ["trace", "debug", "info", "log", "warn", "error", "fatal"] as const) {
				await tools.console[level]("rc5-level-" + level);
			}
			seen.push("continued");
		});
		cli.hooks().onModuleAction("output", "replace", async ({ tools }) => {
			await tools.outputs.set(() => "rc5-old");
			await tools.outputs.set(content => {
				if (!("kind" in content)) seen.push(content.content);
				return undefined;
			}, { level: "warning", events: ["stageReady"] });
			await tools.console.info("rc5-fallback");
			await tools.console.warn("rc5-handled");
			tools.outputs.unset();
			await tools.console.warn("rc5-restored");
			await tools.outputs.set(() => "rc5-audit", { channel: "audit" });
			await tools.console.info("one", { channel: "audit" });
			tools.outputs.reset();
			await tools.console.info("two", { channel: "audit" });
		});
		return seen;
	},
	tests: [
		{
			name: "happy broadcasts to secondary channels before default and honors explicit targets",
			args: ["output", "route"],
			assert({ setup }) {
				expect(setup).toEqual(["audit/broadcast", "file/broadcast", "default/broadcast",
					"audit/one", "file/two", "default/two"]);
			}
		},
		{
			name: "happy routes all console levels and continues after fatal output",
			args: ["output", "levels"],
			assert({ setup, calls }) {
				expect(setup).toEqual(["continued"]);
				expect(calls.filter(call => call.content.startsWith("rc5-level-"))).toEqual([
					{ method: "debug", content: "rc5-level-trace" }, { method: "debug", content: "rc5-level-debug" },
					{ method: "info", content: "rc5-level-info" }, { method: "info", content: "rc5-level-log" },
					{ method: "warn", content: "rc5-level-warn" }, { method: "error", content: "rc5-level-error" },
					{ method: "error", content: "rc5-level-fatal" }
				]);
			}
		},
		{
			name: "happy replaces listeners, falls back on rejection and restores system output",
			args: ["output", "replace"],
			assert({ setup, calls }) {
				expect(setup).toEqual(["rc5-handled"]);
				const rendered = calls.flatMap(call => call.content.match(/rc5-[a-z]+/g) ?? []);
				expect(rendered).toEqual(["rc5-fallback", "rc5-restored", "rc5-audit"]);
			}
		}
	]
});

createRuntimeTests({
	describe: "Event history on a secondary channel",
	cli: {
		channels: { audit: {} },
		events: {
			testStart: { name: "test.start", kind: CoreEventKind.signal, level: CoreLevel.info,
				phase: CoreEventPhase.runtime, scope: CoreEventScope.app },
			testDone: { name: "test.done", kind: CoreEventKind.message, level: CoreLevel.info,
				phase: CoreEventPhase.runtime, scope: CoreEventScope.app, template: "finished {item}" }
		},
		modules: { logger: { actions: { run: {} } } }
	},
	setup(cli) {
		const seen: string[] = [];
		cli.hooks().onModuleAction("logger", "run", async ({ tools }) => {
			await tools.outputs.set(event => {
				if ("kind" in event) seen.push("live/" + event.name);
				return undefined;
			}, { channel: "audit", events: ["testStart"] });
			await tools.signal.info("testStart");
			await tools.message.info("testDone", { values: { item: "sample" } });
			await tools.console.info("ephemeral", { channel: "audit" });
			for (const policy of ["none", "missing", "full"] as const) {
				await tools.outputs.set(event => {
					if (!("kind" in event)) seen.push(policy + "/text");
					else if (event.kind === CoreEventKind.message) seen.push(policy + "/" + event.message);
					else seen.push(policy + "/" + event.name);
					return undefined;
				}, { channel: "audit", events: ["testStart", "testDone"], replayPastEvents: policy });
			}
		});
		return seen;
	},
	tests: [{
		name: "happy replays missing and full history in order with the current listener filter",
		args: ["logger", "run"],
		assert({ setup }) {
			expect(setup).toEqual(["live/test.start", "missing/finished sample",
				"full/test.start", "full/finished sample"]);
		}
	}]
});
