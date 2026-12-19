// NOTE: Builders Role
// - Builders run before the event system exists: static checks (builtin/custom collisions, structure) happen here, before any merge, and fail with CoreError
// - ChannelsBuilder is the only check on channel declarations: it rejects a custom channel named like a builtin
// - ChannelsManager does not validate declarations further
// - Open question (RFC-0002, not planned): keep builtins and customs separate for the whole runtime instead of merging them

import { BUILTIN_CHANNELS, FinalChannels } from "@data";
import { CoreError } from "@helpers";
import { CoreChannelsShape } from "@types";

/**
 * buildChannels
 *
 * Merges built-in channels with user-defined custom channels.
 *
 * Lifecycle position:
 * - executed during `CLI.init()` static bootstrap
 * - runs before managers exist
 * - cannot rely on the core event system yet
 * - therefore reports failures through `CoreError` only
 *
 * Responsibilities:
 * - Prevent overriding of built-in channels
 * - Perform shallow merge
 * - Preserve strong typing via intersection
 *
 * Non-responsibilities:
 * - No deep validation (format, structure, etc.)
 * - No indexing
 * - No runtime guarantees
 *
 * @template TCustom - Custom channels shape
 * @param custom - Optional custom channels definition
 *
 * @throws CoreError if a custom channel overrides a built-in channel
 *
 * @returns Merged channels dictionary (builtins + custom)
 */
export function buildChannels<TCustom extends CoreChannelsShape = {}>(custom?: TCustom): FinalChannels<TCustom> {
	/**
	 * Prevent override of built-in channels.
	 *
	 * Invariant:
	 * - Built-in channels are immutable and cannot be shadowed
	 */

	if (custom) {
		// validate customs
		for (const key in custom) {
			const channel = custom[key];
			if (!channel) continue;

			if (key in BUILTIN_CHANNELS) {
				throw new CoreError(
					'channelsDuplicateName',
					`Channel name "${key}" already exists`
				);
			}

		}
	}

	/**
	 * Merge built-in and custom channels.
	 *
	 * NOTE: Built-in overrides are rejected above; the spread order does not protect them.
	 */
	return {
		...BUILTIN_CHANNELS,
		...(custom ?? {}),
	} as FinalChannels<TCustom>;
}

