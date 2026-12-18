// NOTE:
// - Carrier of a terminal event: thrown by EventsManager.throw(), signalThrow() and messageThrow()
// - The terminal event is NOT dispatched when thrown: dispatch() runs later, in CLI error handling
// - Internal: exported by @helpers, not by the public package entry

// WARNING:
// - A hook that wraps a throw in try/catch swallows the terminal event and the runtime continues (E7)
// - Hook code must rethrow any error whose name is "CoreEventError"

/**
 * CoreEventError
 *
 * Synchronous carrier of a terminal event (level error or fatal).
 *
 * Flow:
 * - EventsManager.throw(), signalThrow() or messageThrow() throws it,
 *   which interrupts the current execution flow at once
 * - the error bubbles up to CLI.run(), whose catch calls handleRuntimeError()
 * - handleRuntimeError() awaits dispatch(): the event is created, translated
 *   for a message, and delivered to the output listeners
 * - the process then exits with exitCode
 * - if dispatch() itself fails, CoreError.panic("eventsFatalTerminalDispatch")
 *   renders the failure and exits with code 1
 *
 * `message` holds the event key, not a rendered text.
 */
export class CoreEventError extends Error {

	/** Process exit code used once the terminal event is dispatched (1 by default). */
	public readonly exitCode: number;

	/** Deferred dispatch of the terminal event, run by CLI error handling. */
	public readonly dispatch: () => Promise<void>;

	/**
	 * @param message - Terminal event key
	 * @param dispatch - Deferred emission of the terminal event
	 * @param exitCode - Process exit code, 1 by default
	 */
	public constructor(
		message: string,
		dispatch: () => Promise<void>,
		exitCode = 1
	) {
		super(message);

		this.name = "CoreEventError";
		this.exitCode = exitCode;
		this.dispatch = dispatch;
	}

}
