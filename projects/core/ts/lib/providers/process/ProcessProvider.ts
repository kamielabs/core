/**
 * NOTE: ProcessProvider is not used by Core logic today ("which" is kept for compatibility and future use).
 */

/**
 * ProcessProvider
 *
 * Abstraction layer for process-level operations.
 *
 * Purpose:
 * - Provide controlled access to system process utilities
 *
 * Current responsibilities:
 * - Locate executable binaries in system PATH (which)
 *
 * Design principles:
 * - Minimal interface (incremental extension)
 * - Replaceable implementation (Node, sandbox, custom runtime)
 *
 * Usage:
 * - Injected via CoreProviders
 * - Accessed through ctx.providers.process
 *
 * @interface ProcessProvider
 */
export interface ProcessProvider {

	/**
	 * Locate a command in the system PATH.
	 *
	 * Behavior:
	 * - Returns absolute path if found
	 * - Returns null if not found
	 *
	 * @param cmd - Command name
	 * @returns string | null
	 */
	which(cmd: string): string | null;
}
