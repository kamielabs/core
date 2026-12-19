import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

/**
 * Builtin engine event declarations.
 *
 * These events cover engine-selection failures detected before a concrete
 * engine instance can run the core lifecycle.
 */
export const BUILTIN_ENGINE_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	engineUnknown: {
		name: 'core.engine.unknown',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core
	},
	engineUnknownRunner: {
		name: 'core.engine.unknown.runner',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.runtime,
		scope: CoreEventScope.core
	},
} as const satisfies CoreEventsShape;
