import {
	RuntimeCoreFacts,
	RuntimeStageFacts,
	RuntimeGlobalsFacts,
	RuntimeModuleFacts,
	RuntimeI18nFacts,
	RuntimeParserFacts
} from "@types";

export enum RuntimeState {
	init,
	bootstrap,
	stage,
	i18n,
	globals,
	module,
	ready
}

export type RuntimeStateRecords =
	Record<string, RuntimeState>;

export const RuntimeStateLabel = {
	init: RuntimeState.init,
	bootstrap: RuntimeState.bootstrap,
	stage: RuntimeState.stage,
	i18n: RuntimeState.i18n,
	globals: RuntimeState.globals,
	module: RuntimeState.module,
	ready: RuntimeState.ready
} as const satisfies RuntimeStateRecords;

export const RuntimeStateToLabel = {
	[RuntimeState.init]: 'init',
	[RuntimeState.bootstrap]: 'bootstrap',
	[RuntimeState.stage]: 'stage',
	[RuntimeState.i18n]: 'i18n',
	[RuntimeState.globals]: 'globals',
	[RuntimeState.module]: 'module',
	[RuntimeState.ready]: 'ready'
} as const satisfies Record<
	RuntimeState,
	keyof typeof RuntimeStateLabel
>;

export type RuntimeStateTransitions = {
	readonly [state in RuntimeState]: readonly RuntimeState[];
}

// -----------------------------------------------------
// CORE RUNTIME FACTS
// -----------------------------------------------------

/**
 * Complete immutable Core runtime facts.
 *
 * Available after all runtime resolution phases have completed.
 * Application-owned runtime state is managed separately.
 */
export type RuntimeFullFacts = {
	readonly bootstrap: RuntimeCoreFacts;
	readonly stage: RuntimeStageFacts;
	readonly i18n: RuntimeI18nFacts;
	readonly globals: RuntimeGlobalsFacts;
	readonly module: RuntimeModuleFacts;

	/**
	 * Temporary exposure until parser diagnostics
	 * are fully event-driven.
	 */
	readonly parser: RuntimeParserFacts;
};

/**
 * Progressive assembly of finalized manager facts.
 *
 * References are assigned as runtime phases complete.
 * Individual finalized facts remain immutable.
 */
export type RuntimeFullDraft = {
	-readonly [K in keyof RuntimeFullFacts]?: RuntimeFullFacts[K];
};

// -----------------------------------------------------
// APPLICATION RUNTIME STATE
// -----------------------------------------------------

/**
 * Application-owned mutable runtime state.
 *
 * Managed independently from Core runtime facts.
 * Excluded from Core runtime freezing.
 */
export type RuntimeAppShape = Record<string, unknown>;
