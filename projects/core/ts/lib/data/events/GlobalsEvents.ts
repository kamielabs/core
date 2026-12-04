import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

// TODO: When builtins and customs will be managed separately, we'll have to create i18n CoreErrors into signal events

/**
 * Builtin globals event declarations.
 *
 * Covers globals state guards, globals declaration/index validation failures,
 * and globals lifecycle flow events.
 */
export const BUILTIN_GLOBALS_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	globalsMissingDraft: {
		name: 'core.globals.missing.draft',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	globalsAlreadyResolved: {
		name: 'core.globals.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	globalsMissingResolved: {
		name: 'core.globals.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	// Globals Indexes Fatal & Error (have to be signals)
	globalsDuplicateEnv: {
		name: 'core.globals.duplicate.env',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	globalsConflictEnv: {
		name: 'core.globals.conflict.env',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	globalsDuplicateFlag: {
		name: 'core.globals.duplicate.flag',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.app
	},
	// FLOW Signals
	globalsInit: {
		name: 'core.globals.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: "Global Flags Manager Init",
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.core
	},
	globalsHooking: {
		name: 'core.globals.hooking',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: "Global Flags Hooking",
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.core
	},
	globalsReady: {
		name: 'core.globals.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: "Global Flags Manager Ready",
		phase: CoreEventPhase.globals,
		scope: CoreEventScope.core,
		trigger: true // Event Triggers are set up on runtime.init(for first flow event) and then ready phase
	},
} as const satisfies CoreEventsShape;
