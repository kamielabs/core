import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import { captureOutput, loadCLI, ProcessExitError, withArgsAndEnv } from "./lib/helpers";

// Locale catalogs, path expansion in stage paths and engine selection,
// pinned as they behave in v0.1.0-rc.7.
// Each run uses a custom stage `lab` (file + localesDir) in a temp directory.

const events = {
	rc7Done: {
		name: "rc7.done", kind: CoreEventKind.message, level: CoreLevel.info,
		phase: CoreEventPhase.runtime, scope: CoreEventScope.app, template: "finished {item}"
	}
} as const;

type Catalog = Record<"events" | "declarations" | "texts", Record<string, unknown>>;
type Engine = "std" | "fed";

let dir = "";
let locales = "";
let source: Catalog = { events: {}, declarations: {}, texts: {} };

const declaration = (stage: { file?: string; localesDir?: string }, engine?: Engine) => ({
	...(engine ? { settings: { engine } } : {}),
	events,
	stages: { lab: {
		file: stage.file ?? join(dir, "lab.env"),
		...(stage.localesDir !== undefined ? { localesDir: stage.localesDir } : {}),
		options: {
			lang: { env: "NODE_CLI_LANG", default: "en" },
			workers: { env: "RC7_WORKERS", default: 2 }
		}
	} },
	modules: { task: { description: "Task", options: { alpha: { long: "alpha", value: true } }, actions: { run: {} } } }
});

type Run = { trace: unknown[]; calls: { method: string; content: string }[]; error: unknown };

async function run(
	envs: Record<string, string>,
	stage: { file?: string; localesDir?: string },
	engine?: Engine
): Promise<Run> {
	const capture = captureOutput();
	const trace: unknown[] = [];
	let error: unknown;
	try {
		await withArgsAndEnv(["task", "run"], { _NODE_CLI_STAGE: "lab", ...envs }, async () => {
			const { CLI } = await loadCLI();
			const cli = CLI.init(declaration(stage, engine));
			const hooks = cli.hooks();
			hooks.onCustomStage("lab", () => { trace.push("stage"); });
			hooks.onGlobals(() => { trace.push("globals"); });
			hooks.onModule("task", () => { trace.push("module"); });
			hooks.onBeforeAction(() => { trace.push("before"); });
			hooks.onModuleAction("task", "run", async ({ tools, runtime }) => {
				trace.push("action", runtime.i18n.lang, runtime.stage.options.workers);
				await tools.message.info("rc7Done", { values: { item: "x" } });
			});
			hooks.onAfterAction(() => { trace.push("after"); });
			await cli.run();
		});
	} catch (err) {
		error = err;
	} finally {
		capture.restore();
	}
	return { trace, calls: capture.calls.map(call => ({ ...call })), error };
}

const writeCatalog = (lang: string, content: unknown) =>
	writeFileSync(join(locales, lang + ".json"), typeof content === "string" ? content : JSON.stringify(content));

const translated = (): Catalog => ({
	events: Object.fromEntries(Object.entries(source.events).map(([key, value]) => [key, "FR " + String(value)])),
	declarations: Object.fromEntries(Object.entries(source.declarations).map(([key, value]) => [key, "FR " + String(value)])),
	texts: Object.fromEntries(Object.entries(source.texts).map(([key, value]) => [key, "FR " + String(value)]))
});

beforeAll(async () => {
	dir = mkdtempSync(join(tmpdir(), "core-test-i18n-"));
	locales = join(dir, "locales");
	mkdirSync(locales);
	writeFileSync(join(dir, "lab.env"), "RC7_WORKERS=4\n");

	// The complete source catalog (every builtin and custom key) as Core resolves it.
	const capture = captureOutput();
	try {
		await withArgsAndEnv(["task", "run"], { _NODE_CLI_STAGE: "lab" }, async () => {
			const { CLI } = await loadCLI();
			const cli = CLI.init(declaration({ localesDir: locales }));
			cli.hooks().onModuleAction("task", "run", () => {
				const { translations } = cli.ctx().i18n.getResolved();
				source = { events: { ...translations.events }, declarations: { ...translations.declarations }, texts: { ...translations.texts } };
			});
			await cli.run();
		});
	} finally {
		capture.restore();
	}

	writeCatalog("fr", translated());
	writeCatalog("de", "{ not json");
	const extraSection = { ...translated(), extra: {} };
	writeCatalog("xs", extraSection);
	const missingKey = translated();
	delete missingKey.events.rc7Done;
	writeCatalog("mk", missingKey);
	const badValue = translated();
	badValue.events.rc7Done = 42;
	writeCatalog("bv", badValue);
	const badPlaceholders = translated();
	badPlaceholders.events.rc7Done = "FR finished";
	writeCatalog("bp", badPlaceholders);
	const unknownKey = translated();
	unknownKey.texts.rc7Unknown = "FR unknown";
	writeCatalog("uk", unknownKey);
});

afterAll(() => {
	rmSync(dir, { recursive: true, force: true });
});

const fullTrace = (lang: string, workers = 4) => ["stage", "globals", "module", "before", "action", lang, workers, "after"];
const rendered = (result: Run, text: string) => result.calls.filter(call => call.content === text).map(call => call.method);

describe("Locale catalogs", () => {
	it("happy loads a complete catalog and renders messages in the stage language", async () => {
		const result = await run({ NODE_CLI_LANG: "fr" }, { localesDir: locales });
		expect(result.error).toBeUndefined();
		expect(result.trace).toEqual(fullTrace("fr"));
		expect(rendered(result, "FR finished x")).toEqual(["info"]);
		expect(result.calls.filter(call => call.content.includes("core.i18n.fallback.used"))).toEqual([]);
	});

	it.each([
		{ label: "an empty localesDir", lang: "fr", localesDir: "", details: 'missing_locales_dir lang:"fr"' },
		{ label: "an invalid language code", lang: "f r", localesDir: undefined, details: 'invalid_language_code lang:"f r"' },
		{ label: "a missing catalog file", lang: "es", localesDir: undefined, details: 'catalog_not_found lang:"es"' },
		{ label: "an invalid JSON catalog", lang: "de", localesDir: undefined, details: 'invalid_catalog_json lang:"de"' },
		{ label: "an extra catalog section", lang: "xs", localesDir: undefined, details: 'invalid_catalog_shape lang:"xs"' },
		{ label: "a missing translation key", lang: "mk", localesDir: undefined, details: 'missing_translation_key lang:"mk" section:events key:"rc7Done"' },
		{ label: "a non-string translation", lang: "bv", localesDir: undefined, details: 'invalid_translation_value lang:"bv" section:events key:"rc7Done"' },
		{ label: "translation placeholders that differ from the source", lang: "bp", localesDir: undefined, details: 'invalid_translation_placeholders lang:"bp" section:events key:"rc7Done"' },
		{ label: "an unknown translation key", lang: "uk", localesDir: undefined, details: 'unknown_translation_key lang:"uk" section:texts key:"rc7Unknown"' }
	])("happy warns and falls back to the source language on $label", async row => {
		const result = await run({ NODE_CLI_LANG: row.lang }, { localesDir: row.localesDir ?? locales });
		expect(result.error).toBeUndefined();
		expect(result.trace).toEqual(fullTrace("en"));
		expect(result.calls.filter(call => call.content.includes("core.i18n.fallback.used"))).toEqual([
			{ method: "warn", content: expect.stringContaining("core.i18n.fallback.used [" + row.details + "]") }
		]);
		expect(rendered(result, "finished x")).toEqual(["info"]);
	});
});

describe("Path expansion in stage paths", () => {
	it.each([
		{ label: "a braced environment variable", localesDir: "${RC7_DIR}/locales" },
		{ label: "a plain environment variable", localesDir: "$RC7_DIR/locales" },
		{ label: "the ~ alias at the start of the path", localesDir: "~/locales" }
	])("happy expands $label in localesDir", async row => {
		const result = await run({ NODE_CLI_LANG: "fr", RC7_DIR: dir, HOME: dir }, { localesDir: row.localesDir });
		expect(result.error).toBeUndefined();
		expect(rendered(result, "FR finished x")).toEqual(["info"]);
	});

	it("happy expands an environment variable in the stage file path", async () => {
		const result = await run({ RC7_DIR: dir }, { file: "${RC7_DIR}/lab.env", localesDir: locales });
		expect(result.error).toBeUndefined();
		expect(result.trace).toEqual(fullTrace("en", 4));
	});

	// known_issues/0006 §8: an unknown variable in localesDir is reported as a missing catalog.
	it("happy falls back with catalog_not_found on an unknown variable in localesDir", async () => {
		const result = await run({ NODE_CLI_LANG: "fr" }, { localesDir: "${RC7_UNKNOWN}/locales" });
		expect(result.error).toBeUndefined();
		expect(result.calls.filter(call => call.content.includes('core.i18n.fallback.used [catalog_not_found lang:"fr"]'))).toHaveLength(1);
	});

	// known_issues/0006 §7 (E4): an unknown variable in the stage file path is a raw Error, not a Core event.
	it("error rejects cli.run() with a raw Error on an unknown variable in the stage file path", async () => {
		const result = await run({}, { file: "${RC7_UNKNOWN}/lab.env", localesDir: locales });
		expect(result.error).toBeInstanceOf(Error);
		expect(result.error).not.toBeInstanceOf(ProcessExitError);
		expect(String(result.error)).toBe('Error: Unable to resolve environment variable "RC7_UNKNOWN".');
		expect(result.trace).toEqual([]);
	});
});

describe("Engine selection", () => {
	it.each(["std", "fed"] as const)("happy runs the full hook sequence with the %s engine", async engine => {
		const result = await run({}, { localesDir: locales }, engine);
		expect(result.error).toBeUndefined();
		expect(result.trace).toEqual(fullTrace("en"));
		expect(rendered(result, "finished x")).toEqual(["info"]);
	});

	it("error rejects an unknown engine at run time", async () => {
		const capture = captureOutput();
		const trace: string[] = [];
		try {
			const execute = withArgsAndEnv(["task", "run"], { _NODE_CLI_STAGE: "lab" }, async () => {
				const { CLI } = await loadCLI();
				const cli = CLI.init({
					// @ts-expect-error only builtin engines are accepted
					settings: { engine: "rc7-unknown" },
					stages: { lab: { file: join(dir, "lab.env"), options: { lang: { env: "NODE_CLI_LANG", default: "en" } } } },
					modules: { task: { actions: { run: {} } } }
				});
				cli.hooks().onModuleAction("task", "run", () => { trace.push("action"); });
				await cli.run();
			});
			await expect(execute).rejects.toMatchObject({ code: 1 });
			expect(trace).toEqual([]);
			expect(capture.getOutput()).toContain("core.engine.unknown");
		} finally {
			capture.restore();
		}
	});
});
