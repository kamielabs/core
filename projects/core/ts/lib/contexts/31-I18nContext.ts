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
	CLISettings,
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

// -----------------------------------------------------
// I18N MANAGER CONTEXT
// -----------------------------------------------------

/**
 * Internal dependency context required by I18nManager.
 *
 * Provides access to Core configuration, event capabilities,
 * helper components and finalized stage facts.
 */
export type I18nManagerContext<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {
	settings: CLISettings;

	events: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	helpers: {
		core: CoreHelpers;
		i18n: I18nHelpers;
	};

	stages: {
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
	TGlobals extends CoreGlobalsShape,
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
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> =
	I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>["trDeclarations"];
