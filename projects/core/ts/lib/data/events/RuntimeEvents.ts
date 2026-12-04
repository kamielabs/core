import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

// TODO: When builtins and customs will be managed separately, we'll have to create i18n CoreErrors into signal events

/**
 * Builtin runtime event declarations.
 *
 * Covers runtime state guards, runtime transition failures, and core-wide
 * runtime flow entry/exit points.
 */
export const BUILTIN_RUNTIME_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	runtimeMissingDraft: {
		name: 'core.runtime.missing.draft',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app
	},
	runtimeAlreadyResolved: {
		name: 'core.runtime.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app
	},
	runtimeMissingResolved: {
		name: 'core.runtime.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app
	},
	// Runtime Transition Fatal (have to be signals)
	runtimeInvalidTransition: {
		name: 'core.runtime.invalid.transition',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app
	},
	runtimeMissingEvent: {
		name: 'core.runtime.missing.event',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app,
		trigger: false
	},

	// FLOW messages
	runtimeInit: {
		name: 'core.runtime.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core,
		trigger: true
	},
	runtimeErrorModuleHelp: {
		name: 'core.runtime.error.module.help',
		level: CoreLevel.error,
		kind: CoreEventKind.message,
		template: "Full Help: {helpCli} help/--help",
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.app,
	},
	runtimeReady: {
		name: 'core.runtime.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: "Runtime fully resolved, enjoy !",
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core,
		trigger: true
	}
} as const satisfies CoreEventsShape;
