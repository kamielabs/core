import { I18nManagerContext } from "@contexts";

import {
	FinalChannels,
	FinalEvents,
	FinalGlobals,
	FinalModules,
	FinalStages,
	FinalTexts
} from "@data";

import {
	ActionInfos,
	ModuleInfos,
	CoreChannelsShape,
	CoreDeclarativeI18nKey,
	CoreEventKind,
	CoreEventsShape,
	CoreGlobalsShape,
	CoreI18nDeclarations,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextI18nKey,
	CoreTextsShape,
	CoreTranslationsShape,
	ExternalCatalogResult,
	I18nTranslations,
	LoadJsonFileError,
	type LoadJsonFileResult,
	RuntimeAppShape,
	RuntimeI18nFacts,
} from "@types";


const DEFAULT_PROCESS_LANG = "en";


export class I18nManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private readonly _ctx: I18nManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Final builtin + custom text declarations.
	 *
	 * This dictionary is already merged by the declarations builder.
	 */
	private readonly _events: FinalEvents<TEvents>;
	private readonly _declarations: CoreI18nDeclarations<TChannels, TStages, TGlobals, TModules>;
	private readonly _texts: FinalTexts<TTexts>;

	/**
	 * Facts resolved for the current execution.
	 */
	private _resolved: RuntimeI18nFacts | undefined;

	private constructor(
		ctx: I18nManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		events: FinalEvents<TEvents>,
		channels: FinalChannels<TChannels>,
		stages: FinalStages<TStages>,
		globals: FinalGlobals<TGlobals>,
		modules: FinalModules<TModules>,
		texts: FinalTexts<TTexts>
	) {
		this._ctx = ctx;

		this._events = events;
		this._declarations = {
			channels,
			stages,
			globals,
			modules
		}
		this._texts = texts;

		this._resolved = undefined;
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: I18nManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		events: FinalEvents<TEvents>,
		channels: FinalChannels<TChannels>,
		stages: FinalStages<TStages>,
		globals: FinalGlobals<TGlobals>,
		modules: FinalModules<TModules>,
		texts: FinalTexts<TTexts>
	): I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new I18nManager(ctx, events, channels, stages, globals, modules, texts);
	}

	// -----------------------------------------------------
	// INITIALIZATION
	// -----------------------------------------------------

	public async init(): Promise<void> {
		/*
		 * No declaration index is required yet.
		 *
		 * Static declarations have already been constructed
		 * by the constructor.
		 */
	}

	// -----------------------------------------------------
	// RESOLUTION
	// -----------------------------------------------------
	public async resolve(): Promise<void> {
		if (this.isResolved()) {
			return this._ctx.events.throw("i18nAlreadyResolved");
		}

		const stage = this._ctx.stages.getResolved();
		const requestedLang = String(stage.options.lang ?? "");
		const lang = requestedLang.trim() === "" ? DEFAULT_PROCESS_LANG : requestedLang;

		const events: CoreTranslationsShape = Object.create(null);
		const declarations: CoreTranslationsShape = Object.create(null);
		const texts: CoreTranslationsShape = Object.create(null);

		await this._resolveEventTranslations(events);
		this._resolveDescriptionsDeclarations(declarations);
		this._resolveTextTranslations(texts);
		const source: I18nTranslations = { events, declarations, texts };

		if (lang === DEFAULT_PROCESS_LANG) {
			this._setResolved({ lang, translations: source });
			return;
		}

		const catalog = await this._loadExternalCatalog(lang, stage.localesDir, source);
		if (catalog.ok) {
			this._setResolved({ lang, translations: catalog.translations });
			return;
		}

		this._setResolved({ lang: DEFAULT_PROCESS_LANG, translations: source });

		const details: string[] = [catalog.code, `lang:${JSON.stringify(lang)}`];
		if (catalog.section !== undefined) details.push(`section:${catalog.section}`);
		if (catalog.key !== undefined) details.push(`key:${JSON.stringify(catalog.key)}`);
		await this._ctx.events.warn("i18nFallbackUsed", { details });
	}

	private async _loadExternalCatalog(
		lang: string,
		localesDir: string | undefined,
		source: I18nTranslations
	): Promise<ExternalCatalogResult> {
		if (!/^[a-zA-Z0-9]+(?:[-_][a-zA-Z0-9]+)*$/.test(lang)) {
			return { ok: false, code: "invalid_language_code" };
		}

		if (typeof localesDir !== "string" || localesDir.trim() === "") {
			return { ok: false, code: "missing_locales_dir" };
		}

		const separator = /[\\/]$/.test(localesDir) ? "" : "/";
		const file = `${localesDir}${separator}${lang}.json`;

		let result: LoadJsonFileResult;
		try {
			result = this._ctx.helpers.core.loadJsonFile(file);
		} catch {
			return { ok: false, code: "catalog_unreadable" };
		}

		if (!result.ok) {
			switch (result.error) {
				case LoadJsonFileError.FileNotFound: return { ok: false, code: "catalog_not_found" };
				case LoadJsonFileError.InvalidJson: return { ok: false, code: "invalid_catalog_json" };
				default: return { ok: false, code: "catalog_unreadable" };
			}
		}

		return this._ctx.helpers.i18n.validateLocaleCatalog(result.data, source);
	}

	private async _resolveEventTranslations(translations: CoreTranslationsShape) {
		const events: CoreEventsShape = this._events;
		for (const [key, event] of Object.entries(events)) {
			if (event.kind !== CoreEventKind.message) continue;

			if (typeof event.template !== "string") {
				return this._ctx.events.throw("i18nInvalidCatalog", {
					details: [`Missing source template for event: ${key}`]
				});
			}

			translations[key] = event.template;
		}

	}

	private _resolveDescriptionsDeclarations(translations: CoreTranslationsShape): void {
		const addDescription = (path: string, description: string | undefined) => {
			if (typeof description === "string") {
				translations[`${path}.description`] = description;
			}
		};

		const addOptions = (
			path: string,
			options: Readonly<Record<string, { readonly description?: string }>> | undefined
		) => {
			for (const [name, option] of Object.entries(options ?? {})) {
				addDescription(`${path}.${name}`, option.description);
			}
		};

		const channels: CoreChannelsShape = this._declarations.channels;
		for (const [name, channel] of Object.entries(channels)) {
			addDescription(`channels.${name}`, channel.description);
		}

		const stages: CoreStagesShape = this._declarations.stages;
		for (const [name, stage] of Object.entries(stages)) {
			addOptions(`stages.${name}.options`, stage.options);
		}

		const globals: CoreGlobalsShape = this._declarations.globals;
		for (const [groupName, group] of Object.entries(globals)) {
			for (const [optionName, option] of Object.entries(group)) {
				const path = `globals.${groupName}.${optionName}`;

				addDescription(path, option.description);

				if (Array.isArray(option.cli)) {
					for (const flag of option.cli) {
						addDescription(`${path}.cli.${flag.long}`, flag.description);
					}
				} else if (option.cli) {
					const cliPath = `${path}.cli.${option.cli.long}`
					const desc = option.cli.description;
					addDescription(cliPath, desc);
				}
			}
		}

		// Description keys follow the declaration tree: a sub-module
		// lives under its container's `modules` branch
		// ("modules.workspaces.modules.exclusions.description").
		const addModule = (path: string, module: ModuleInfos) => {
			addDescription(path, module.description);
			addOptions(`${path}.options`, module.options);

			for (const branch of ["actions", "defaultAction", "singleAction"] as const) {
				const actions: Readonly<Record<string, ActionInfos>> = module[branch] ?? {};

				for (const [actionName, action] of Object.entries(actions)) {
					const actionPath = `${path}.${branch}.${actionName}`;

					addDescription(actionPath, action.description);
					addOptions(`${actionPath}.options`, action.options);
				}
			}

			for (const [subModuleName, subModule] of Object.entries(module.modules ?? {})) {
				addModule(`${path}.modules.${subModuleName}`, subModule);
			}
		};

		const modules: CoreModulesShape = this._declarations.modules;
		for (const [moduleName, module] of Object.entries(modules)) {
			addModule(`modules.${moduleName}`, module);
		}
	}

	private _resolveTextTranslations(texts: CoreTranslationsShape): void {
		const sources: CoreTextsShape = this._texts;

		for (const [key, source] of Object.entries(sources)) {
			texts[key] = source;
		}
	}

	public isResolved(): boolean {
		return this._resolved !== undefined;
	}

	public getResolved(): RuntimeI18nFacts {
		if (this._resolved === undefined) {
			return this._ctx.events.throw("i18nMissingResolved");
		}

		return this._resolved;
	}

	private _setResolved(facts: RuntimeI18nFacts): void {
		if (this._resolved !== undefined) {
			this._ctx.events.throw(
				"i18nAlreadyResolved"
			);
		}

		this._resolved = this._ctx.helpers.core.deepFreeze(this._ctx.helpers.core.deepClone(facts));
	}


	/**
		 * Inject dynamic placeholder values into a translated string.
		 *
		 * Placeholder format:
		 * - `{key}`
		 *
		 * Behavior:
		 * - If `values` is not provided, text is returned unchanged
		 * - If a placeholder key exists in `values`, it is replaced
		 * - If a placeholder key is missing, i18nMissingMessageValues is emitted
		 *   and the original placeholder is preserved
		 *
		 * This method is intentionally tolerant:
		 * - it never fails
		 * - it preserves unresolved placeholders for visibility/debugging
		 *
		 * @param text - Raw translated text
		 * @param values - Optional placeholder values
		 * @returns Injected text
		 */
	// private _inject(
	// 	text: string,
	// 	values?: Record<string, string>
	// ): string {
	//
	// 	if (!values) return text;
	//
	// 	return text.replace(I18N_PLACEHOLDER_PATTERN, (_match, key) => {
	//
	// 		if (key in values) {
	// 			return values[key]!;
	// 		}
	//
	// 		return `{${key}}`;
	// 	});
	// }

	/**
	 * Translate a statically declared key into its resolved runtime string.
	 *
	 * Behavior:
	 * - The translation dictionary must already be resolved
	 * - The key is restricted to builtin and custom i18n declarations
	 * - Placeholder values are injected through `_inject()`
	 * - The resolved translation content is returned directly as a string
	 *
	 * Runtime guarantees:
	 * - Every declared key was validated during `resolve()`
	 * - No language fallback occurs at lookup time
	 * - No translation source is loaded or reinterpreted at lookup time
	 * - The active language and translation dictionary remain immutable
	 *   for the whole execution
	 *
	 * Guard behavior:
	 * - If called before resolution, `getResolved()` emits `i18nNotResolved`
	 * - A missing dictionary entry represents an impossible runtime state
	 *
	 * @param key - Statically declared translation key
	 * @param options - Optional runtime placeholder values
	 * @returns Resolved and injected translation string
	 */
	public tr(
		key: string,
		options?: { values?: Record<string, string> }
	): string {
		const facts = this._resolved;
		if (facts === undefined) {
			this._ctx.events.throw("i18nMissingResolved");
		}

		const template = facts.translations.declarations[key];
		if (!Object.hasOwn(facts.translations.declarations, key) || template === undefined) {
			this._ctx.events.throw("i18nMissingTranslationKeys", { details: [key] });
		}

		return this._ctx.helpers.i18n.inject(template, options?.values);
	}

	public trEvent(
		key: string,
		options?: { values?: Record<string, string> }
	): string {
		const facts = this._resolved;
		if (facts === undefined) {
			this._ctx.events.throw("i18nMissingResolved");
		}

		const events = facts.translations.events;
		const template = events[key];
		if (!Object.hasOwn(events, key) || template === undefined) {
			this._ctx.events.throw("i18nMissingTranslationKeys", { details: [key] });
		}

		return this._ctx.helpers.i18n.inject(template, options?.values);
	}

	public trDeclarations(
		key: CoreDeclarativeI18nKey<TChannels, TStages, TGlobals, TModules>
	): string {
		return this._readResolvedTranslation("declarations", key);
	}

	public trText(
		key: CoreTextI18nKey<TTexts>,
		options?: { values?: Record<string, string> }
	): string {
		const template = this._readResolvedTranslation("texts", key);

		return this._ctx.helpers.i18n.inject(template, options?.values);
	}

	private _readResolvedTranslation(
		domain: "declarations" | "texts",
		key: string
	): string {
		const facts = this._resolved;
		if (facts === undefined) {
			this._ctx.events.throw("i18nMissingResolved");
		}

		const dictionary = facts.translations[domain];
		const value = dictionary[key];

		if (!Object.hasOwn(dictionary, key) || value === undefined) {
			this._ctx.events.throw("i18nMissingTranslationKeys", { details: [`${domain}: ${key}`] });
		}

		return value;
	}

}
