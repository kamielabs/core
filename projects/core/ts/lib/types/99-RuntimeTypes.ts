import {
	RuntimeCoreFacts,
	RuntimeStageFacts,
	RuntimeGlobalsFacts,
	RuntimeModuleFacts,
	RuntimeI18nFacts,
	RuntimeParserFacts
} from "@types";

export enum RuntimeStateEnum {
	init,
	bootstrap,
	stage,
	i18n,
	globals,
	module,
	ready
};

export const RuntimeStateToLabel = {
	0: 'init',
	1: 'bootstrap',
	2: 'stage',
	3: 'i18n',
	4: 'globals',
	5: 'module',
	6: 'ready',
};

export const RuntimeStateFromLabel = {
	'init': RuntimeStateEnum.init,
	'bootstrap': RuntimeStateEnum.bootstrap,
	'stage': RuntimeStateEnum.stage,
	'i18n': RuntimeStateEnum.i18n,
	'globals': RuntimeStateEnum.globals,
	'module': RuntimeStateEnum.module,
	'ready': RuntimeStateEnum.ready,
};

export type RuntimeStateLabel = keyof typeof RuntimeStateFromLabel;

export type RuntimeStateTransitions = {
	[state in RuntimeStateEnum]: RuntimeStateEnum[];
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
