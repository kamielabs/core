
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
	i18nMissingTranslationKeys: {
		name: 'core.i18n.missing.translation.keys',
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
	i18nFallbackUsed: {
		name: 'core.i18n.fallback.used',
		level: CoreLevel.warning,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.i18n,
		scope: CoreEventScope.app
	},

} as const satisfies CoreEventsShape;
