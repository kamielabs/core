import type {
	FinalChannels,
	FinalEvents,
	FinalGlobals,
	FinalModules,
	FinalStages,
	FinalTexts,
} from "@data";

import {
	CoreEventKind,
	CoreEventsShape,
	CoreStagesShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreChannelsShape,
} from "@types";



// -----------------------------------------------------
// TEXTS
// -----------------------------------------------------

/**
 * Application text declarations.
 *
 * Each key is a public business-text key and each value is its embedded
 * English source. Builtin and custom texts use the same flat shape.
 */
export type CoreTextsShape =
	Record<string, string>;


// -----------------------------------------------------
// INTERNAL TYPE HELPERS
// -----------------------------------------------------

type StringKeyOf<T> =
	Extract<keyof T, string>;

/**
 * Produce one i18n key only when the declaration explicitly owns a string
 * description.
 *
 * This deliberately ignores optional `description` members inherited only
 * from a broad shape. Concrete declarations must retain their literal
 * structure through `as const satisfies ...`.
 */
type DescriptionI18nKey<
	TDeclaration,
	TPath extends string,
> =
	TDeclaration extends {
		readonly description: string;
	}
	? `${TPath}.description`
	: never;

/**
 * Description keys for a declaration dictionary stored under `options`.
 *
 * Module and action options use their declaration-dictionary key as their
 * canonical path segment. Their CLI `long`, `short` and aliases are parser
 * identities and never become i18n keys here.
 */
type OptionsI18nKeys<
	TOptions,
	TPath extends string,
> = {
	[K in StringKeyOf<TOptions>]:
	DescriptionI18nKey<
		TOptions[K],
		`${TPath}.${K}`
	>;
}[StringKeyOf<TOptions>];


// -----------------------------------------------------
// EVENT KEYS
// -----------------------------------------------------

/**
 * Keys of every builtin or custom event that owns a translatable message.
 * Signal events are excluded by their discriminating `kind`.
 */
export type CoreEventI18nKey<
	TEvents extends CoreEventsShape,
> = {
	[K in StringKeyOf<FinalEvents<TEvents>>]:
	FinalEvents<TEvents>[K] extends {
		readonly kind: CoreEventKind.message;
	}
	? K
	: never;
}[StringKeyOf<FinalEvents<TEvents>>];


// -----------------------------------------------------
// BUSINESS TEXT KEYS
// -----------------------------------------------------

/**
 * Keys exposed to business hooks through the public text translator.
 *
 * This domain contains autonomous application texts only. It cannot address
 * event messages or Core-owned declarative descriptions.
 */
export type CoreTextI18nKey<
	TTexts extends CoreTextsShape,
> =
	StringKeyOf<FinalTexts<TTexts>>;


// -----------------------------------------------------
// STAGE DECLARATIVE KEYS
// -----------------------------------------------------

// -----------------------------------------------------
// STAGE DECLARATIVE KEYS
// -----------------------------------------------------

type StageOptionsI18nKeys<
	TStage,
	TStageName extends string,
> =
	TStage extends {
		readonly options: infer TOptions;
	}
	? OptionsI18nKeys<
		TOptions,
		`stages.${TStageName}.options`
	>
	: never;

/**
 * Core-owned stage declaration keys.
 */
export type CoreStageI18nKey<
	TStages extends CoreStagesShape,
> = {
	[S in StringKeyOf<FinalStages<TStages>>]:
	StageOptionsI18nKeys<
		FinalStages<TStages>[S],
		S
	>;
}[StringKeyOf<FinalStages<TStages>>];



// -----------------------------------------------------
// GLOBAL DECLARATIVE KEYS
// -----------------------------------------------------

/**
 * A global CLI binding is stored in an array, so it has no stable dictionary
 * key. Its canonical long flag is therefore used as its i18n path segment.
 */
type CLIFlagI18nKey<
	TFlag,
	TPath extends string,
> =
	TFlag extends {
		readonly long: infer TLong extends string;
		readonly description: string;
	}
	? `${TPath}.${TLong}.description`
	: never;

type CLIFlagsI18nKeys<
	TFlags,
	TPath extends string,
> =
	TFlags extends readonly unknown[]
	? CLIFlagI18nKey<
		TFlags[number],
		TPath
	>
	: never;

type GlobalI18nKeys<
	TGlobal,
	TGroupName extends string,
	TGlobalName extends string,
> =
	| DescriptionI18nKey<
		TGlobal,
		`globals.${TGroupName}.${TGlobalName}`
	>
	| (
		TGlobal extends {
			readonly cli: infer TFlags;
		}
		? CLIFlagsI18nKeys<
			TFlags,
			`globals.${TGroupName}.${TGlobalName}.cli`
		>
		: never
	);

type GlobalGroupI18nKeys<
	TGroup,
	TGroupName extends string,
> = {
	[K in StringKeyOf<TGroup>]:
	GlobalI18nKeys<
		TGroup[K],
		TGroupName,
		K
	>;
}[StringKeyOf<TGroup>];

/**
 * Core-owned global declaration keys.
 *
 * This includes both the option description and every explicitly declared
 * CLI-flag description within each global group.
 */
export type CoreGlobalI18nKey<
	TGlobals extends CoreGlobalsShape,
> = {
	[G in StringKeyOf<FinalGlobals<TGlobals>>]:
	GlobalGroupI18nKeys<
		FinalGlobals<TGlobals>[G],
		G
	>;
}[StringKeyOf<FinalGlobals<TGlobals>>];


// -----------------------------------------------------
// MODULE DECLARATIVE KEYS
// -----------------------------------------------------

type ActionI18nKeys<
	TAction,
	TPath extends string,
> =
	| DescriptionI18nKey<
		TAction,
		TPath
	>
	| (
		TAction extends {
			readonly options: infer TOptions;
		}
		? OptionsI18nKeys<
			TOptions,
			`${TPath}.options`
		>
		: never
	);

type ActionsContainerI18nKeys<
	TActions,
	TPath extends string,
> = {
	[A in StringKeyOf<TActions>]:
	ActionI18nKeys<
		TActions[A],
		`${TPath}.${A}`
	>;
}[StringKeyOf<TActions>];

type ModuleI18nKeys<
	TModule,
	TModuleName extends string,
> =
	| DescriptionI18nKey<
		TModule,
		`modules.${TModuleName}`
	>
	| (
		TModule extends {
			readonly options: infer TOptions;
		}
		? OptionsI18nKeys<
			TOptions,
			`modules.${TModuleName}.options`
		>
		: never
	)
	| (
		TModule extends {
			readonly actions: infer TActions;
		}
		? ActionsContainerI18nKeys<
			TActions,
			`modules.${TModuleName}.actions`
		>
		: never
	)
	| (
		TModule extends {
			readonly defaultAction: infer TDefaultAction;
		}
		? ActionsContainerI18nKeys<
			TDefaultAction,
			`modules.${TModuleName}.defaultAction`
		>
		: never
	)
	| (
		TModule extends {
			readonly singleAction: infer TSingleAction;
		}
		? ActionsContainerI18nKeys<
			TSingleAction,
			`modules.${TModuleName}.singleAction`
		>
		: never
	);

/**
 * Core-owned module declaration keys.
 *
 * The projection preserves every real module branch independently:
 * - module descriptions;
 * - module-option descriptions;
 * - named actions and their option descriptions;
 * - `defaultAction.__defaultAction__` and its option descriptions;
 * - `singleAction.__singleAction__`.
 */
export type CoreModuleI18nKey<
	TModules extends CoreModulesShape,
> = {
	[M in StringKeyOf<FinalModules<TModules>>]:
	ModuleI18nKeys<
		FinalModules<TModules>[M],
		M
	>;
}[StringKeyOf<FinalModules<TModules>>];

export type CoreChannelI18nKey<TChannels extends CoreChannelsShape> =
	OptionsI18nKeys<FinalChannels<TChannels>, "channels">;
// -----------------------------------------------------
// DECLARATIVE AND COMPLETE KEY DOMAINS
// -----------------------------------------------------

/**
 * Keys reserved for Core declaration materialization.
 *
 * This is the domain accepted by `declarativeTr()` during manager resolution.
 */
export type CoreDeclarativeI18nKey<
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
> =
	| CoreChannelI18nKey<TChannels>
	| CoreStageI18nKey<TStages>
	| CoreGlobalI18nKey<TGlobals>
	| CoreModuleI18nKey<TModules>;

/**
 * Exhaustive key union known by one Core instance.
 *
 * Translation methods should still expose their narrower domain-specific key
 * type. This union is intended for internal validation and shared utilities.
 */
export type CoreI18nKey<
	TChannels extends CoreChannelsShape,
	TEvents extends CoreEventsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
> =
	| CoreEventI18nKey<TEvents>
	| CoreDeclarativeI18nKey<
		TChannels,
		TStages,
		TGlobals,
		TModules
	>
	| CoreTextI18nKey<TTexts>;

// -----------------------------------------------------
// I18nDeclarative Dictionary
// -----------------------------------------------------
export type CoreI18nDeclarations<
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
> = {
	channels: FinalChannels<TChannels>;
	stages: FinalStages<TStages>;
	globals: FinalGlobals<TGlobals>;
	modules: FinalModules<TModules>;
};
// -----------------------------------------------------
// RUNTIME FACTS
// -----------------------------------------------------

export type I18nTranslations = {
	readonly events: Readonly<Partial<CoreTranslationsShape>>;
	readonly declarations: Readonly<Partial<CoreTranslationsShape>>;
	readonly texts: Readonly<Partial<CoreTranslationsShape>>;
}

/**
 * Immutable i18n facts resolved once for the current execution.
 */
export type RuntimeI18nFacts = {
	lang: string;
	readonly translations: I18nTranslations
};

export type CoreTranslationsShape = Record<string, string>;

export type CatalogRejection = {
	ok: false;
	code:
	| "invalid_catalog_shape"
	| "missing_translation_key"
	| "unknown_translation_key"
	| "invalid_translation_value"
	| "invalid_translation_placeholders";
	section?: keyof I18nTranslations;
	key?: string;
};

export type LocaleCatalogValidation =
	| {
		ok: true;
		translations: I18nTranslations;
	}
	| CatalogRejection;

export type ExternalCatalogResult = LocaleCatalogValidation | {
	ok: false;
	code: "invalid_language_code" | "missing_locales_dir" | "catalog_not_found" | "catalog_unreadable" | "invalid_catalog_json";
	section?: never;
	key?: never;
};

