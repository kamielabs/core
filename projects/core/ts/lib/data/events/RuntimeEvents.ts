import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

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
		scope: CoreEventScope.core
	},
	runtimeAlreadyResolved: {
		name: 'core.runtime.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core
	},
	runtimeMissingResolved: {
		name: 'core.runtime.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core
	},
	// Runtime Transition Fatal (have to be signals)
	runtimeInvalidTransition: {
		name: 'core.runtime.invalid.transition',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core
	},
	runtimeMissingEvent: {
		name: 'core.runtime.missing.event',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core,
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
