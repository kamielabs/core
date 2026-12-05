import { FinalEvents } from "@data";
import {
	ChannelName,
	CoreLevel,
	CoreLevelLabel,
	CoreChannelsShape
} from "@types";

// -----------------------------------------------------
// EVENT ENUMS
// -----------------------------------------------------

/**
 * Declarative event kind.
 *
 * - `signal`: a non-translatable event.
 * - `message`: an event carrying a translatable message.
 */
export enum CoreEventKind {
	signal,
	message
}

/**
 * Canonical lifecycle phases used by declarative and runtime events.
 */
export enum CoreEventPhase {
	declarative,
	bootstrap,
	stage,
	i18n,
	parser,
	globals,
	modules,
	single,
	runtime
}

/**
 * Declarative event scope used for event filtering.
 *
 * Scope is independent of the origin of the event declaration.
 */
export enum CoreEventScope {
	core,
	app
}

/**
 * Origin of a runtime event declaration.
 *
 * Builtin events originate from the core, while custom events
 * originate from the application.
 */
export enum CoreEventOrigin {
	core,
	app
}

export type EventKindRecords = Record<string, CoreEventKind>;
export type EventPhaseRecords = Record<string, CoreEventPhase>;
export type EventScopeRecords = Record<string, CoreEventScope>;
export type EventOriginRecords = Record<string, CoreEventOrigin>;

/**
 * Canonical string-to-enum mapping for event kinds.
 */
export const CoreEventKindLabel = {
	signal: CoreEventKind.signal,
	message: CoreEventKind.message,
} as const satisfies EventKindRecords;

/**
 * Canonical string-to-enum mapping for event phases.
 */
export const CoreEventPhaseLabel = {
	declarative: CoreEventPhase.declarative,
	bootstrap: CoreEventPhase.bootstrap,
	stage: CoreEventPhase.stage,
	i18n: CoreEventPhase.i18n,
	parser: CoreEventPhase.parser,
	globals: CoreEventPhase.globals,
	modules: CoreEventPhase.modules,
	single: CoreEventPhase.single,
	runtime: CoreEventPhase.runtime,
} as const satisfies EventPhaseRecords;

/**
 * Canonical string-to-enum mapping for event scopes.
 */
export const CoreEventScopeLabel = {
	core: CoreEventScope.core,
	app: CoreEventScope.app
} as const satisfies EventScopeRecords;

/**
 * Canonical string-to-enum mapping for event origins.
 */
export const CoreEventOriginLabel = {
	core: CoreEventOrigin.core,
	app: CoreEventOrigin.app
} as const satisfies EventOriginRecords;

// -----------------------------------------------------
// DECLARATIVE EVENTS
// -----------------------------------------------------

/**
 * Common metadata shared by declarative and runtime events.
 *
 * `name` is the canonical event identifier.
 * `label` is an optional human-readable rendering hint.
 * `trigger` marks events eligible for FED flow dispatch.
 */
export type CoreEventBase<
	Name extends string,
	Kind extends CoreEventKind,
	Level extends CoreLevel,
	Phase extends CoreEventPhase,
	Scope extends CoreEventScope
> = {
	name: Name;
	kind: Kind;
	level: Level;
	phase: Phase;
	scope: Scope;
	label?: string;
	trigger?: boolean;
};

/**
 * Generic event metadata without kind-specific payload constraints.
 *
 * Declarative and runtime specializations are defined separately.
 */
export type CoreEvent<
	Name extends string
> = CoreEventBase<
	Name,
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope
>;

/**
 * Valid declarative event definition.
 *
 * Message events require a source translation template.
 * Signal events do not accept a translation template.
 */
export type CoreEventDeclaration<
	Name extends string
> = CoreEvent<Name> & (
	| { kind: CoreEventKind.message; template: string }
	| { kind: CoreEventKind.signal; template?: never }
);

/**
 * Dictionary of declarative events.
 *
 * Keys are programmatic aliases.
 * `event.name` remains the canonical runtime identifier.
 */
export type CoreEventsShape = {
	[Key: string]: CoreEventDeclaration<string>;
};

/**
 * Final declarative event registry produced by EventsBuilder.
 *
 * Contains the merged builtin and custom event dictionary
 * and its declarative lookup indexes.
 *
 * Index entries reference declaration keys, not runtime event IDs.
 */
export type CoreEventsShapeDecl<
	TEvents extends CoreEventsShape
> = {
	list: FinalEvents<TEvents>;
	indexes: {
		byName: Record<string, string>;
		byKind: Record<CoreEventKind, string[]>;
		byPhase: Record<CoreEventPhase, string[]>;
		byLevel: Record<CoreLevel, string[]>;
	};
};

// -----------------------------------------------------
// RUNTIME EVENTS
// -----------------------------------------------------

/**
 * Runtime instance of a signal event.
 *
 * Signal events can carry details but cannot carry
 * translation interpolation values.
 */
export type RuntimeCoreSignalEvent<
	Name extends string
> = CoreEventBase<
	Name,
	CoreEventKind.signal,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope
> & {
	count: number;
	id: string;
	ts: number;
	origin: CoreEventOrigin;

	/**
	 * Historical delivery state indexed by channel name.
	 *
	 * A channel is marked as true after successful listener execution.
	 * An absent entry indicates that no delivery has been recorded.
	 */
	dispatched: Partial<Record<string, true>>;

	details?: string[];
	values?: never;
};

/**
 * Runtime instance of a message event.
 *
 * The message contains its resolved and interpolated translation.
 * Message events may retain interpolation values but cannot carry
 * signal details.
 */
export type RuntimeCoreMessageEvent<
	Name extends string
> = CoreEventBase<
	Name,
	CoreEventKind.message,
	CoreLevel,
	CoreEventPhase,
	CoreEventScope
> & {
	count: number;
	id: string;
	ts: number;
	origin: CoreEventOrigin;

	/**
	 * Historical delivery state indexed by channel name.
	 *
	 * A channel is marked as true after successful listener execution.
	 * An absent entry indicates that no delivery has been recorded.
	 */
	dispatched: Partial<Record<string, true>>;

	readonly message: string;
	values?: Record<string, string>;
	details?: never;
};

/**
 * Runtime event union handled by the core event pipeline.
 */
export type RuntimeCoreEvent<
	Name extends string
> =
	| RuntimeCoreSignalEvent<Name>
	| RuntimeCoreMessageEvent<Name>;

// -----------------------------------------------------
// RUNTIME EVENT REGISTRY
// -----------------------------------------------------

/**
 * Mutable runtime event registry maintained by EventsManager.
 *
 * Contains:
 * - the chronological event list;
 * - direct lookup by runtime event ID;
 * - secondary indexes by kind, phase, level, scope and origin.
 *
 * Secondary indexes reference runtime event IDs.
 */
export type LiveCoreEventsDict = {
	list: RuntimeCoreEvent<string>[];
	byId: Record<string, RuntimeCoreEvent<string>>;
	index: {
		byKind: Partial<Record<CoreEventKind, string[]>>;
		byPhase: Partial<Record<CoreEventPhase, string[]>>;
		byLevel: Partial<Record<CoreLevel, string[]>>;
		byScope: Partial<Record<CoreEventScope, string[]>>;
		byOrigin: Partial<Record<CoreEventOrigin, string[]>>;
	};
};

// -----------------------------------------------------
// RUNTIME EVENT FILTERS
// -----------------------------------------------------

/**
 * Criteria used to query historical runtime events.
 *
 * Omitted or null criteria disable their corresponding filters.
 * Active criteria are combined using intersection semantics.
 */
export type RuntimeEventFilters<
	TChannels extends CoreChannelsShape
> = {
	kind?: keyof typeof CoreEventKindLabel | null;
	phase?: keyof typeof CoreEventPhaseLabel | null;

	/** Exact severity level. */
	level?: keyof typeof CoreLevelLabel | null;

	/** Minimum accepted severity level. */
	minLevel?: keyof typeof CoreLevelLabel | null;

	/** Exact event scope. */
	scope?: keyof typeof CoreEventScopeLabel | null;

	/** Minimum accepted event scope. */
	minScope?: keyof typeof CoreEventScopeLabel | null;

	/** Origin of the event declaration. */
	origin?: keyof typeof CoreEventOriginLabel | null;

	/** Substring matched against the canonical event name. */
	nameContains?: string | null;

	/** Channel whose historical delivery state is inspected. */
	channel?: ChannelName<TChannels> | null;

	/**
	 * Expected delivery state for the selected channel.
	 *
	 * Applied only when a channel is provided.
	 */
	dispatched?: boolean | null;
};

// -----------------------------------------------------
// EVENT KEY EXTRACTION
// -----------------------------------------------------

/**
 * Extract event keys by declared level.
 */
export type EventKeysByLevel<
	TEvents extends CoreEventsShape,
	TLevel extends CoreLevel
> = keyof {
	[K in keyof TEvents as
	TEvents[K]["level"] extends TLevel ? K : never
	]: true;
};

/**
 * Extract event keys matching both kind and level.
 */
export type EventKeysByKindAndLevel<
	TEvents extends CoreEventsShape,
	TKind extends CoreEventKind,
	TLevel extends CoreLevel
> = keyof {
	[K in keyof TEvents as
	TEvents[K]["kind"] extends TKind
	? TEvents[K]["level"] extends TLevel
	? K
	: never
	: never
	]: true;
};

/**
 * Terminal signal keys (`error` or `fatal`).
 */
export type TerminalSignalKeys<
	TEvents extends CoreEventsShape
> = EventKeysByKindAndLevel<
	TEvents,
	CoreEventKind.signal,
	CoreLevel.error | CoreLevel.fatal
>;

/**
 * Terminal message keys (`error` or `fatal`).
 */
export type TerminalMessageKeys<
	TEvents extends CoreEventsShape
> = EventKeysByKindAndLevel<
	TEvents,
	CoreEventKind.message,
	CoreLevel.error | CoreLevel.fatal
>;

/**
 * All terminal event keys regardless of kind.
 */
export type TerminalEventKeys<
	TEvents extends CoreEventsShape
> = EventKeysByLevel<
	TEvents,
	CoreLevel.error | CoreLevel.fatal
>;

// -----------------------------------------------------
// EMIT OPTIONS
// -----------------------------------------------------

/**
 * Emit payload allowed for a given declarative event.
 *
 * - signals accept `details`;
 * - messages accept `values`.
 */
export type EmitOptionsForEvent<
	E extends CoreEvent<string>
> =
	E["kind"] extends CoreEventKind.signal
	? { details?: string[]; values?: never }
	: E["kind"] extends CoreEventKind.message
	? { values?: Record<string, string>; details?: never }
	: never;

/**
 * Emit payload allowed for a given event key in a dictionary.
 */
export type EmitOptionsForKey<
	TEvents extends CoreEventsShape,
	K extends keyof TEvents
> = EmitOptionsForEvent<TEvents[K]>;

// -----------------------------------------------------
// EVENT SELECTORS
// -----------------------------------------------------

/**
 * Declarative event selector accepted by listener registration APIs.
 *
 * A dictionary key targets one declared event.
 * The wildcard targets all events eligible for the listener.
 */
export type EventSelector<
	TEvents extends CoreEventsShape
> =
	| keyof TEvents
	| "*";

// -----------------------------------------------------
// FLOW LISTENERS
// -----------------------------------------------------

/**
 * Listener shape dedicated to FED flow orchestration.
 *
 * Flow listeners never carry a channel because channels are reserved
 * for output dispatch.
 */
export type EventFlowListener = {
	handler: (event: RuntimeCoreEvent<string>) => Promise<void> | void;
	channel?: never;
};
