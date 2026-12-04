
import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

// TODO: When builtins and customs will be managed separately, we'll have to create i18n CoreErrors into signal events

/**
 * Builtin i18n event declarations.
 *
 * Covers i18n state guards, language/dictionary validation failures, and
 * translation lookup warnings/fallback reporting.
 */
export const BUILTIN_I18N_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	i18nAlreadyResolved: {
		name: 'core.i18n.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.core
	},
	i18nMissingResolved: {
		name: 'core.i18n.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.core
	},
	// FLOW Signals
	i18nInit: {
		name: 'core.i18n.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.core
	},
	i18nReady: {
		name: 'core.i18n.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.core
	},
	i18nInvalidCatalog: {
		name: 'core.i18n.invalid.catalog',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	// I18n Lang & Messages Resolution Fatal & Error
	i18nMissingLang: {
		name: 'core.i18n.missing.lang',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	i18nMissingBuiltinMessage: {
		name: 'core.i18n.missing.builtin.message',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	i18nTranslationsLoadFailed: {
		name: 'core.i18n.translations.load.failed',
		kind: CoreEventKind.signal,
		level: CoreLevel.fatal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},

	i18nInvalidTranslationEntries: {
		name: 'core.i18n.invalid.translation.entries',
		kind: CoreEventKind.signal,
		level: CoreLevel.fatal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},

	i18nMissingTranslationKeys: {
		name: 'core.i18n.missing.translation.keys',
		kind: CoreEventKind.signal,
		level: CoreLevel.fatal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	i18nUnknownTranslationKeys: {
		name: 'core.i18n.unknown.translation.keys',
		kind: CoreEventKind.signal,
		level: CoreLevel.fatal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	// i18nUnknownKeys: {
	// 	name: 'core.i18n.unknown.keys',
	// 	level: CoreLevel.fatal,
	// 	kind: CoreEventKind.signal,
	// 	phase: CoreEventPhase.i18n,
	// 	scope: CoreEventScope.app
	// },
	// // I18n warnings, issued but not blocking core to run
	// i18nMissingKeys: {
	// 	name: 'core.i18n.missing.keys',
	// 	level: CoreLevel.warning,
	// 	kind: CoreEventKind.signal,
	// 	phase: CoreEventPhase.i18n,
	// 	scope: CoreEventScope.app
	// },
	i18nMissingResolvedTranslation: {
		name: 'core.i18n.missing.resolved.translation',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	i18nMissingMessageValues: {
		name: 'core.i18n.missing.message.values',
		level: CoreLevel.warning,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},
	i18nFallbackUsed: {
		name: 'core.i18n.fallback.used',
		level: CoreLevel.warning,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},

} as const satisfies CoreEventsShape;
