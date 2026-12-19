import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

/**
 * Builtin bootstrap event declarations.
 *
 * Covers bootstrap state guards and bootstrap lifecycle flow entry/exit points.
 */
export const BUILTIN_BOOTSTRAP_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	bootstrapAlreadyResolved: {
		name: 'core.bootstrap.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.bootstrap,
		scope: CoreEventScope.core
	},
	bootstrapMissingResolved: {
		name: 'core.bootstrap.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.bootstrap,
		scope: CoreEventScope.core
	},
	// FLOW Signals
	bootstrapInit: {
		name: 'core.bootstrap.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.bootstrap,
		scope: CoreEventScope.core
	},
	bootstrapReady: {
		name: 'core.bootstrap.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.bootstrap,
		scope: CoreEventScope.core,
		trigger: true // Event Triggers are set up on runtime.init(for first flow event) and then ready phase
	}
} as const satisfies CoreEventsShape;
