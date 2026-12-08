import type {
	RuntimeService,
	SnapshotService,
	ToolsService
} from "@services";

/**
 * Internal Core services container.
 *
 * Groups the services responsible for constructing
 * developer-facing context views and capabilities.
 */
export type CoreServicesContext = {

	/** Constructs phase-specific developer hook tools. */
	tools: ToolsService;

	/** Constructs snapshots of Core declarations. */
	snapshot: SnapshotService;

	/** Constructs phase-specific runtime context views. */
	runtime: RuntimeService;
};
