import { FinalChannels, FinalEvents } from "@data";
import {
	CoreLevel,
	CoreLevelLabel,
	CoreEventScope,
	CoreEventScopeLabel,
	CoreEventsShape,
	EventSelector,
	RuntimeCoreEvent
} from "@types";

// -----------------------------------------------------
// CHANNELS
// -----------------------------------------------------

export type CoreChannel = {
	description?: string;
};

export type CoreChannelsShape = {
	[Name: string]: CoreChannel;
};

export type ChannelName<
	TChannels extends CoreChannelsShape
> = keyof FinalChannels<TChannels> & string;

// -----------------------------------------------------
// OUTPUT LISTENER HANDLER
// -----------------------------------------------------

export type OutputListenerHandler = (
	content: OutputContent
) => Promise<string | undefined> | string | undefined;

// -----------------------------------------------------
// EVENT FILTER
// -----------------------------------------------------

/**
 * Public event selector accepted by listener registration methods.
 *
 * - `"*"`: all events
 * - one selector: one event
 * - selector array: an explicit event set
 */
export type OutputEventSelection<
	TEvents extends CoreEventsShape
> =
	| "*"
	| EventSelector<FinalEvents<TEvents>>
	| readonly EventSelector<FinalEvents<TEvents>>[];

/**
 * Canonical event filter stored by the ChannelsManager.
 *
 * Event selectors are resolved to runtime event names before storage.
 */
export type OutputEventFilter =
	| "*"
	| ReadonlySet<string>;

// -----------------------------------------------------
// STORED OUTPUT LISTENER
// -----------------------------------------------------

/**
 * Output listener stored against one channel.
 *
 * The channel itself is not duplicated here: it is the key of the listener
 * store and therefore remains the single source of truth.
 */
export type OutputListener = {
	handler: OutputListenerHandler;
	events: OutputEventFilter;
	level?: CoreLevel;
	scope: CoreEventScope;
};

export type OutputListenerStore<TChannels extends CoreChannelsShape> = Map<ChannelName<TChannels>, OutputListener>;

// -----------------------------------------------------
// INTERNAL REGISTRATION OPTIONS
// -----------------------------------------------------

/**
 * Core-facing listener registration options.
 *
 * Internal Core methods use resolved enum values while event selectors remain
 * ergonomic and are canonicalized by the ChannelsManager.
 */
export type RegisterOutputListenerOptions<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape
> = {
	channel?: ChannelName<TChannels> | undefined;
	level?: CoreLevel | undefined;
	scope?: CoreEventScope | undefined;
	events?: OutputEventSelection<TEvents> | undefined;
};

// -----------------------------------------------------
// Event Replay Options
// -----------------------------------------------------
export enum CoreEventReplayPolicy {
	none,
	missing,
	full
}

export type EventReplayPolicyRecords = Record<string, CoreEventReplayPolicy>;

export const CoreEventReplayPolicyLabel = {
	none: CoreEventReplayPolicy.none,
	missing: CoreEventReplayPolicy.missing,
	full: CoreEventReplayPolicy.full
} as const satisfies EventReplayPolicyRecords;
// -----------------------------------------------------
// TOOLS API OPTIONS
// -----------------------------------------------------

/**
 * Hook-facing listener options exposed through ToolsService bindings.
 *
 * Labels are intentionally accepted here. The ChannelsManager owns their
 * conversion to enum values; ToolsService only exposes bound methods.
 */
export type SetOutputListenerOptions<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape
> = {
	channel?: ChannelName<TChannels>;
	level?: keyof typeof CoreLevelLabel;
	scope?: keyof typeof CoreEventScopeLabel;
	events?: OutputEventSelection<TEvents>;
	replayPastEvents?: keyof typeof CoreEventReplayPolicyLabel;
};

// -----------------------------------------------------
// ACTIVE LISTENER
// -----------------------------------------------------

export type ActiveOutputListener = {
	source: "system" | "runtime";
	listener: OutputListener;
};

// -----------------------------------------------------
// OUTPUT RESULT
// -----------------------------------------------------

export type OutputResult =
	| string
	| undefined
	| {
		dispatched: true;
	};

// -----------------------------------------------------
// FUTURE RUNTIME STRING DISPATCH
// -----------------------------------------------------

/**
 * Minimal runtime message routed through a resolved channel.
 *
 * This is not an event: it has no lifecycle identity, count, scope, origin,
 * phase or dispatch history.
 */
export type ConsoleOutputOptions<
	TChannels extends CoreChannelsShape
> = {
	channel?:
	| ChannelName<TChannels>
	| readonly ChannelName<TChannels>[];
};

export type OutputContent =
	| RuntimeCoreEvent<string>
	| {
		content: string;
		level: CoreLevel;
	};
