import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

// NOTE:
// - Invariant: no manager uses message events during its init; dictionaries are built and checked before any runtime brick, so init only emits signals
// - Message events need resolved i18n: they start after the i18n phase (RuntimeManager: _setI18n() then _setParser())
// - Parser events are therefore messages, except the two state guards parserMissingDraft and parserMissingResolved, which are signals

/**
 * Builtin parser event declarations.
 *
 * Covers parser state guards, strict phase-order violations, and parser
 * lifecycle flow events.
 */
export const BUILTIN_PARSER_EVENTS = {
	// INIT/DICTS FATAL ERRORS (have to be signals)
	parserMissingDraft: {
		name: 'core.parser.missing.draft',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserMissingResolved: {
		name: 'core.parser.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	// FLOW Messages (Fatal Invalid Phase here is consider like a flow event)
	parserInit: {
		name: 'core.parser.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: 'Parser Init',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.core
	},
	parserInvalidPhase: {
		name: 'core.parser.invalid.phase',
		level: CoreLevel.fatal,
		kind: CoreEventKind.message,
		template: 'Parser Invalid Phase ! needed: {neededPhase}, received: {currentPhase}, from: {method}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownGlobalFlag: {
		name: 'core.parser.unknown.global.flag',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Global Flag: {flag}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownModuleFlag: {
		name: 'core.parser.unknown.module.flag',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Module Flag: {flag}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownActionFlag: {
		name: 'core.parser.unknown.action.flag',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Action Flag: {flag}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserDuplicateFlag: {
		name: 'core.parser.duplicate.flag',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Duplicate flag {flag} for option {opt} in {scope} scope',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserMissingFlagValue: {
		name: 'core.parser.missing.flag.value',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Flag "{flag}" requires a value ({flag}=<value>)',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnexpectedFlagValue: {
		name: 'core.parser.unexpected.flag.value',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Flag "{flag}" does not accept a value',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserInvalidShortGroup: {
		name: 'core.parser.invalid.short.group',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Flag "{flag}" requires a value and cannot appear before the end of a short group',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserMissingModule: {
		name: 'core.parser.missing.module',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Module is missing',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserMissingAction: {
		name: 'core.parser.missing.action',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Action for module {module} is missing',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownModule: {
		name: 'core.parser.unknown.module',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Module: {module}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserMissingSubModule: {
		name: 'core.parser.missing.sub.module',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Sub-module of module {module} is missing',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownSubModule: {
		name: 'core.parser.unknown.sub.module',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Sub-module: {subModule} in module {module}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUnknownAction: {
		name: 'core.parser.unknown.action',
		level: CoreLevel.warning,
		kind: CoreEventKind.message,
		template: 'Unknown Action: {action} in module {module}',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageSingle: {
		name: 'core.parser.usage.single',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "Full Help: {helpCli}",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageModular: {
		name: 'core.parser.usage.modular',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "See help for modular usage.",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageAllModules: {
		name: 'core.parser.usage.all.modules',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "See help for the list of modules.",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageModule: {
		name: 'core.parser.usage.module',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "Help: {helpCli} {module}",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageAction: {
		name: 'core.parser.usage.action',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "Help: {helpCli} {module} {action}",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageGlobalFlag: {
		name: 'core.parser.usage.global.flag',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "See help for global flags.",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageModuleFlag: {
		name: 'core.parser.usage.module.flag',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "Help: {helpCli} {module} {action} {flag}",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserUsageActionFlag: {
		name: 'core.parser.usage.action.flag',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "See help for action flags.",
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.app
	},
	parserReady: {
		name: 'core.parser.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: 'Parser Ready !',
		phase: CoreEventPhase.parser,
		scope: CoreEventScope.core
	}

} as const satisfies CoreEventsShape;

