import type { CoreHelpers } from "@helpers";

/**
 * Internal dependency context required by MetaManager.
 *
 * Provides access to shared Core utilities used
 * to construct independent metadata snapshots.
 */
export type MetaManagerContext = {
	helpers: {

		/** Metadata cloning and freezing utilities. */
		core: CoreHelpers;
	};
};
