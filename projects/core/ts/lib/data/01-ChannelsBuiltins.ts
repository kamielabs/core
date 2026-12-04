import { CoreChannelsShape } from "@types";

export const BUILTIN_CHANNELS = {
	default: {
		description: "Default Terminal Output"
	}
} as const satisfies CoreChannelsShape

/**
 * Concrete builtin event dictionary type inferred from `BUILTIN_EVENTS_CHANNELS`.
 */
export type BuiltinChannels = typeof BUILTIN_CHANNELS;

/**
 * Final channels dictionary shape once builtin and custom events are merged.
 */
export type FinalChannels<TChannels extends CoreChannelsShape> = BuiltinChannels & TChannels;
