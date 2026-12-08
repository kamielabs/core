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

/**
 * Declarative channel metadata.
 *
 * A channel identifies an output destination and may expose
 * a translatable description.
 */
export type CoreChannel = {
	description?: string;
};

/**
 * Dictionary of declarative channels indexed by their canonical names.
 */
export type CoreChannelsShape = {
	[Name: string]: CoreChannel;
};

/**
 * Canonical names of all builtin and custom channels.
 */
export type ChannelName<
	TChannels extends CoreChannelsShape
> = keyof FinalChannels<TChannels> & string;

// -----------------------------------------------------
// OUTPUT LISTENER HANDLER
// -----------------------------------------------------

/**
 * Synchronous or asynchronous handler for a channel output.
 *
 * A returned string is rendered through the native console.
 * Returning undefined suppresses native rendering without
 * requesting fallback to another listener.
 */
export type OutputListenerHandler = (
	content: OutputContent
) => Promise<string | undefined> | string | undefined;

// -----------------------------------------------------
// EVENT FILTER
// -----------------------------------------------------

/**
 * Declarative event selection accepted by output listeners.
 *
 * Supports one event selector or an array of selectors.
 * A wildcard or an empty array accepts all events.
 */
export type OutputEventSelection<
	TEvents extends CoreEventsShape
> =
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
 * Resolved output listener stored against one channel.
 *
 * The channel name is owned by the listener store.
 *
 * The level filter applies to both events and console outputs.
 * Scope and event filters apply to events only.
 * Warning, error and fatal events bypass scope filtering.
 * An omitted level accepts every severity level.
 */
export type OutputListener = {
	handler: OutputListenerHandler;
	events: OutputEventFilter;
	level?: CoreLevel;
	scope: CoreEventScope;
};

/**
 * Listener registry containing at most one listener per channel.
 */
export type OutputListenerStore<
	TChannels extends CoreChannelsShape
> = Map<ChannelName<TChannels>, OutputListener>;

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
// EVENT REPLAY POLICY
// -----------------------------------------------------

/**
 * Historical event replay policy applied when registering
 * a runtime output listener.
 *
 * - `none`: do not replay historical events.
 * - `missing`: replay events not previously delivered to the channel.
 * - `full`: replay all historical events.
 *
 * Listener filters remain applicable to every replayed event.
 */
export enum CoreEventReplayPolicy {
	none,
	missing,
	full
}

export type EventReplayPolicyRecords =
	Record<string, CoreEventReplayPolicy>;

/**
 * Canonical string-to-enum mapping for event replay policies.
 */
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
 * conversion to enum values when required, event selector resolution
 * and historical replay. ToolsService only exposes bound methods.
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
// OUTPUT CONTENT AND ROUTING
// -----------------------------------------------------

/**
 * Routing options for textual console outputs.
 *
 * - Omitted channel selection broadcasts to all declared channels.
 * - A single channel targets one destination.
 * - An array targets an explicit set of destinations.
 * - An empty array suppresses dispatch.
 */
export type ConsoleOutputOptions<
	TChannels extends CoreChannelsShape
> = {
	channel?:
	| ChannelName<TChannels>
	| readonly ChannelName<TChannels>[];
};

/**
 * Unified content accepted by output listeners.
 *
 * An output is either a runtime event or a textual console message.
 *
 * Textual messages carry a severity level but no event identity,
 * lifecycle metadata or dispatch history.
 */
export type OutputContent =
	| RuntimeCoreEvent<string>
	| {
		content: string;
		level: CoreLevel;
	};
