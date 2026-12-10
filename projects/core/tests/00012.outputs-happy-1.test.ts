import { format } from "node:util";
import { expect, expectTypeOf } from "vitest";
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
			await tools.outputs.set(content =>
				"kind" in content || typeof content.content !== "string" ? undefined : content.content
			);
			for (const level of ["trace", "debug", "info", "log", "warn", "error", "fatal"] as const) {
				await tools.console[level]("rc5-level-" + level);
			}
			seen.push("continued");
		});
		cli.hooks().onModuleAction("output", "replace", async ({ tools }) => {
			await tools.outputs.set(() => "rc5-old");
			await tools.outputs.set(content => {
				if (!("kind" in content) && typeof content.content === "string") seen.push(content.content);
				return undefined;
			}, { level: "info", events: ["stageReady"] });
			await tools.console.debug("rc5-filtered");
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
		}, {
			name: "happy replaces listeners, discards rejected outputs and restores system output",
			args: ["output", "replace"],
			assert({ setup, calls }) {
				expect(setup).toEqual(["rc5-handled"]);
				const rendered = calls.flatMap(call =>
					call.content.match(/rc5-[a-z]+/g) ?? []
				);
				expect(rendered).toEqual([
					"rc5-restored",
					"rc5-audit"
				]);
			}
		}
	]
});

createRuntimeTests({
	describe: "Event history on a secondary channel",
	cli: {
		channels: { audit: {} },
		events: {
			testStart: {
				name: "test.start", kind: CoreEventKind.signal, level: CoreLevel.info,
				phase: CoreEventPhase.runtime, scope: CoreEventScope.app
			},
			testDone: {
				name: "test.done", kind: CoreEventKind.message, level: CoreLevel.info,
				phase: CoreEventPhase.runtime, scope: CoreEventScope.app, template: "finished {item}"
			}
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

createRuntimeTests({
	describe: "Runtime listener precedence and scope filtering",
	cli: {
		settings: {
			console: {
				level: "trace",
				scope: "core",
				colors: false
			}
		},
		events: {
			rc5ScopeTrace: {
				name: "rc5.scope.trace",
				kind: CoreEventKind.signal,
				level: CoreLevel.trace,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.core
			},
			rc5ScopeDebug: {
				name: "rc5.scope.debug",
				kind: CoreEventKind.signal,
				level: CoreLevel.debug,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.core
			},
			rc5ScopeInfo: {
				name: "rc5.scope.info",
				kind: CoreEventKind.signal,
				level: CoreLevel.info,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.core
			},
			rc5ScopeApp: {
				name: "rc5.scope.app",
				kind: CoreEventKind.signal,
				level: CoreLevel.info,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.app
			},
			rc5ScopeWarning: {
				name: "rc5.scope.warning",
				kind: CoreEventKind.signal,
				level: CoreLevel.warning,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.core
			},
			rc5SelectorWarning: {
				name: "rc5.selector.warning",
				kind: CoreEventKind.signal,
				level: CoreLevel.warning,
				phase: CoreEventPhase.runtime,
				scope: CoreEventScope.core
			}
		},
		modules: {
			output: {
				actions: {
					filters: {}
				}
			}
		}
	},
	setup(cli) {
		const seen: string[] = [];

		cli.hooks().onModuleAction("output", "filters", async ({ tools }) => {
			await tools.outputs.set(content => {
				if ("kind" in content) seen.push(content.name);
				return undefined;
			}, {
				scope: "app",
				events: [
					"rc5ScopeTrace",
					"rc5ScopeDebug",
					"rc5ScopeInfo",
					"rc5ScopeApp",
					"rc5ScopeWarning"
				]
			});

			await tools.signal.trace("rc5ScopeTrace");
			await tools.signal.debug("rc5ScopeDebug");
			await tools.signal.info("rc5ScopeInfo");
			await tools.signal.info("rc5ScopeApp");
			await tools.signal.warn("rc5ScopeWarning");
			await tools.signal.warn("rc5SelectorWarning");

			await tools.outputs.set(content => {
				if ("kind" in content) seen.push(content.name);
				return undefined;
			}, {
				scope: "core",
				level: "info",
				events: ["rc5ScopeDebug"]
			});

			await tools.signal.debug("rc5ScopeDebug");

			tools.outputs.unset();

			await tools.signal.info("rc5ScopeInfo");
		});

		return seen;
	},
	tests: [{
		name: "happy applies exclusive listener filters and bypasses scope from warning",
		args: ["output", "filters"],
		assert({ setup, calls }) {
			expect(setup).toEqual([
				"rc5.scope.app",
				"rc5.scope.warning"
			]);

			const rendered = calls.flatMap(call =>
				call.content.match(/rc5\.(scope|selector)\.[a-z]+/g) ?? []
			);

			expect(rendered).toEqual([
				"rc5.scope.info"
			]);
		}
	}]
});

class Rc5Invoice {
	readonly id: string;

	constructor(id: string) {
		this.id = id;
	}
}

type Rc5Circular = { name: string; self?: Rc5Circular };

const rc5Map = new Map<string, number>([["rc5", 1]]);
const rc5Invoice = new Rc5Invoice("rc5-invoice");
const rc5Error = new Error("rc5-error");
const rc5Circular: Rc5Circular = { name: "rc5-circular" };
rc5Circular.self = rc5Circular;

createRuntimeTests({
	describe: "Console values of any type",
	cli: {
		settings: { console: { colors: false } },
		channels: { audit: {} },
		modules: { output: { actions: { values: {} } } }
	},
	setup(cli) {
		const seen: unknown[] = [];
		cli.hooks().onModuleAction("output", "values", async ({ tools }) => {
			// Compile-time contract only, never executed.
			const consoleSignatureChecks = (value: unknown): void => {
				void tools.console.info(value, { channel: "audit" });
				// @ts-expect-error routing options are an object, console methods are not variadic
				void tools.console.info("a", "b");
				// @ts-expect-error the console value is mandatory
				void tools.console.info();
			};
			void consoleSignatureChecks;

			await tools.outputs.set(content => {
				if (!("kind" in content)) seen.push(content.content);
				return undefined;
			});
			await tools.console.info(rc5Map);
			await tools.console.info(rc5Invoice);
			await tools.console.error(rc5Error);
			await tools.console.info(rc5Circular);
			await tools.console.info(undefined);

			tools.outputs.unset();

			await tools.console.info(undefined);
			await tools.console.info(rc5Map);
			await tools.console.info("rc5 %s verbatim");
		});
		return seen;
	},
	tests: [{
		name: "happy passes any console value by identity and separates received undefined from returned undefined",
		args: ["output", "values"],
		assert({ setup, calls }) {
			expect(setup).toHaveLength(5);
			expect(setup?.[0]).toBe(rc5Map);
			expect(setup?.[1]).toBe(rc5Invoice);
			expect(setup?.[2]).toBe(rc5Error);
			expect(setup?.[3]).toBe(rc5Circular);
			expect(setup?.[4]).toBeUndefined();

			expect(calls.slice(-3)).toEqual([
				{ method: "info", content: "undefined" },
				{ method: "info", content: format(rc5Map) },
				{ method: "info", content: "rc5 %s verbatim" }
			]);
			expect(calls.filter(call => call.content === "undefined")).toHaveLength(1);
			expect(calls.filter(call => call.content === format(rc5Map))).toHaveLength(1);
			expect(calls.filter(call => call.content.includes("rc5-"))).toEqual([]);
		}
	}]
});

const rc5LocalTime = (ts: number): string => {
	const d = new Date(ts);
	const pad = (value: number, size = 2): string => String(value).padStart(size, "0");
	return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
};

createRuntimeTests({
	describe: "Console output timestamps",
	cli: {
		settings: { console: { colors: false, showTS: true } },
		channels: { audit: {} },
		modules: { output: { actions: { stamped: {} } } }
	},
	setup(cli) {
		const stamp = { before: 0, ts: Number.NaN, after: 0, received: 0, prefixes: [] as boolean[], bareTs: Number.NaN };
		cli.hooks().onModuleAction("output", "stamped", async ({ tools }) => {
			await tools.outputs.set(content => {
				if (!("kind" in content)) {
					expectTypeOf(content.ts).toEqualTypeOf<number>();
					expectTypeOf(content.prefix).toEqualTypeOf<boolean>();
					stamp.prefixes.push(content.prefix);
					if (content.prefix) stamp.ts = content.ts;
					else stamp.bareTs = content.ts;
					stamp.received++;
				}
				return undefined;
			}, { channel: "audit" });

			stamp.before = Date.now();
			await tools.console.info("rc5 stamped");
			stamp.after = Date.now();
			await tools.console.info("rc5 bare", { prefix: false });
		});
		return stamp;
	},
	tests: [{
		name: "happy stamps console outputs at emission, renders the same timestamp on every channel and skips it without prefix",
		args: ["output", "stamped"],
		assert({ setup, calls }) {
			expect(setup?.received).toBe(2);
			expect(setup?.prefixes).toEqual([true, false]);
			expect(setup?.bareTs).toBeGreaterThanOrEqual(setup?.after ?? Number.NaN);
			expect(setup?.ts).toBeGreaterThanOrEqual(setup?.before ?? Number.NaN);
			expect(setup?.ts).toBeLessThanOrEqual(setup?.after ?? Number.NaN);
			expect(calls.filter(call => call.content.endsWith("rc5 stamped"))).toEqual([
				{ method: "info", content: `[${rc5LocalTime(setup?.ts ?? 0)}] rc5 stamped` }
			]);
			expect(calls.filter(call => call.content.endsWith("rc5 bare"))).toEqual([
				{ method: "info", content: "rc5 bare" }
			]);
		}
	}]
});

createRuntimeTests({
	describe: "Builtin help and version through Core consoles",
	cli: {
		meta: { version: "3.2.1" },
		settings: { console: { colors: false, showTS: true } }
	},
	setup(cli) {
		const seen: { level: CoreLevel; prefix: boolean; text: string }[] = [];
		cli.hooks().onGlobals(async ({ tools }) => {
			await tools.outputs.set(content => {
				if ("kind" in content || typeof content.content !== "string") return undefined;
				seen.push({ level: content.level, prefix: content.prefix, text: content.content });
				return content.content;
			}, { channel: "default" });
		});
		return seen;
	},
	tests: [{
		name: "happy routes version to the default listener without prefix",
		args: ["version"],
		expectOutput: ["Version: 3.2.1"],
		assert({ setup, calls }) {
			expect(setup).toHaveLength(1);
			expect(setup?.[0]).toMatchObject({ level: CoreLevel.info, prefix: false });
			expect(calls.every(call => !call.content.startsWith("["))).toBe(true);
		}
	}, {
		name: "happy routes help to the default listener without prefix",
		args: ["help"],
		expectOutput: ["Full Help:"],
		assert({ setup }) {
			expect(setup).toHaveLength(1);
			expect(setup?.[0]).toMatchObject({ level: CoreLevel.info, prefix: false });
		}
	}, {
		name: "error routes help errors to the default listener without prefix",
		args: ["help", "rc5-unknown-module"],
		expectedExitCode: 1,
		expectOutput: ["Help Error: Invalid Module Name \"rc5-unknown-module\""],
		assert({ setup, calls }) {
			expect(setup).toHaveLength(1);
			expect(setup?.[0]).toMatchObject({ level: CoreLevel.error, prefix: false });
			expect(calls.filter(call => call.content.startsWith("Help Error:")).map(call => call.method)).toEqual(["error"]);
		}
	}]
});
