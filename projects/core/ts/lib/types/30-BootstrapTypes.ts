// -----------------------------------------------------
// SCRIPT INVOCATION
// -----------------------------------------------------

/**
 * Normalized script invocation captured during bootstrap.
 *
 * The original command line and application arguments are
 * preserved as separate immutable sequences.
 */
export interface RuntimeScript {
	/** Complete process argument vector. */
	readonly full: readonly string[];

	/** Script path as provided by the process argument vector. */
	readonly raw: string;

	/** Script name without its detected extension. */
	readonly name: string;

	/** Directory containing the script. */
	readonly path: string;

	/** Script filename including its extension. */
	readonly file: string;

	/** Script extension detected during bootstrap. */
	readonly ext: string;

	/** Application arguments, excluding Node.js and the script path. */
	readonly args: readonly string[];
}

// -----------------------------------------------------
// PROCESS ENVIRONMENT
// -----------------------------------------------------

/**
 * Read-only snapshot of process environment variables
 * captured during bootstrap.
 */
export type RuntimeEnv = Readonly<NodeJS.ProcessEnv>;

// -----------------------------------------------------
// RUNTIME FACTS
// -----------------------------------------------------

/**
 * Immutable process facts captured once during bootstrap.
 *
 * These facts provide the initial execution context for all
 * subsequent runtime resolution phases.
 */
export interface RuntimeCoreFacts {
	/** Node.js executable as provided by the process argument vector. */
	readonly node: string;

	/** Normalized script invocation. */
	readonly script: RuntimeScript;

	/** Working directory captured during bootstrap. */
	readonly cwd: string;

	/** Environment variable snapshot. */
	readonly envs: RuntimeEnv;
}
