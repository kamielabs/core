import type {
	CoreHelpers,
	I18nHelpers
} from "@helpers";

import type {
	EventsManager,
	I18nManager,
	StagesManager
} from "@managers";

import type {
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape,
	CLISettings
} from "@types";

/**
 * Internal dependency context required by I18nManager.
 *
 * Provides access to event capabilities, shared helper
 * components and finalized stage facts.
 *
 * NOTE:
 * - Internationalization resolution depends on finalized stage facts.
 * - Translation catalogs are resolved once per execution.
 *
 * WARNING:
 * - Resolution diagnostics must not depend on unresolved translations.
 * - The active language and resolved catalogs must remain immutable.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type I18nManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {

	/**
	 * Core configuration settings.
	 *
	 * NOTE:
	 * - Intentionally retained for future internationalization
	 *   configuration and warning controls.
	 * - skipI18nWarnings is currently reserved and inactive.
	 * - Not read by I18nManager in this release: the field only
	 *   reserves the dependency for these future controls.
	 */
	settings: CLISettings;

	/** Internationalization resolution diagnostics. */
	events: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	helpers: {

		/** File loading, cloning and freezing utilities. */
		core: CoreHelpers;

		/** Catalog validation and placeholder injection utilities. */
		i18n: I18nHelpers;
	};

	stages: {

		/** Retrieves finalized stage runtime facts. */
		getResolved: StagesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["getResolved"];
	};
};

// -----------------------------------------------------
// DEVELOPER TRANSLATION METHODS
// -----------------------------------------------------

/**
 * Resolves a standalone text using the active
 * internationalization catalog.
 *
 * Supports builtin and application text keys,
 * with optional placeholder value injection.
 *
 * NOTE:
 * - Text keys belong to the standalone text domain.
 * - Event messages and declarative descriptions are separate domains.
 *
 * WARNING:
 * - Requires finalized internationalization facts.
 * - Must not be exposed before internationalization resolution.
 */
export type I18nTextMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trText"];

/**
 * Resolves a declarative description using the active
 * internationalization catalog.
 *
 * Accepts canonical description keys derived from
 * Core declaration dictionaries.
 *
 * NOTE:
 * - Intended for descriptions owned by Core declarations.
 * - Independent from standalone texts and event messages.
 *
 * WARNING:
 * - Requires finalized internationalization facts.
 * - Must not be exposed before internationalization resolution.
 */
export type I18nDescriptionMethod<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trDeclarations"];
