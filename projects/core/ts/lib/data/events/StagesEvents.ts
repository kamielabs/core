import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope,
	CoreEventsShape
} from "@types";

// TODO: When builtins and customs will be managed separately, we'll have to create stages CoreErrors into signal events

/**
 * Builtin stages event declarations.
 *
 * Covers stages state guards, stage selection/option validation failures, and
 * stage lifecycle flow events.
 */
export const BUILTIN_STAGES_EVENTS = {
	// INIT/DICTS FATAL ERRORS
	stagesMissingDraft: {
		name: 'core.stages.missing.draft',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stagesAlreadyResolved: {
		name: 'core.stages.already.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stagesMissingResolved: {
		name: 'core.stages.missing.resolved',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	// FLOW Signals
	stageInit: {
		name: 'core.stage.init',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.core
	},
	stageHooking: {
		name: 'core.stage.hooking',
		level: CoreLevel.trace,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.core
	},
	stageReady: {
		name: 'core.stage.ready',
		level: CoreLevel.trace,
		kind: CoreEventKind.message,
		template: 'Stage {stage} Ready!',
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.core,
		trigger: true // Event Triggers are set up on runtime.init(for first flow event) and then ready phase
	},
	// Stage Resolution Fatal Errors
	stageDuplicateEnv: {
		name: 'core.stage.duplicate.env',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stageMissing: {
		name: 'core.stage.missing',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stageMissingFile: {
		name: 'core.stage.missing.file',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stageMissingLocalesDir: {
		name: 'core.stage.missing.locales.dir',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stageMissingLang: {
		name: 'core.stage.missing.lang',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	stageMissingWorkingDir: {
		name: 'core.stage.missing.working.dir',
		level: CoreLevel.fatal,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	// Value errors: user input from stage file or environment.
	// Signal, not message: i18n is resolved after the stage phase.
	stageOptionInvalidType: {
		name: 'core.stage.option.invalid.type',
		level: CoreLevel.error,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
	// Invalid stage file value: ignored with a warning (persisted state must stay repairable)
	stageOptionInvalidFileType: {
		name: 'core.stage.option.invalid.file.type',
		level: CoreLevel.warning,
		kind: CoreEventKind.signal,
		phase: CoreEventPhase.stage,
		scope: CoreEventScope.app
	},
} as const satisfies CoreEventsShape;
