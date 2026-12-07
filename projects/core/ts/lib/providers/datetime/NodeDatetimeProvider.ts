import { DatetimeProvider } from "./DatetimeProvider";

/**
 * NodeDatetimeProvider
 *
 * Default Node.js implementation of DatetimeProvider.
 *
 * Implementation details:
 * - Uses native Date API
 * - Provides ISO-based formatting
 *
 * Behavior:
 * - now(): returns Date.now()
 * - format():
 *   - Converts timestamp to ISO string
 *   - Extracts time portion (HH:mm:ss.sss)
 *   - Removes trailing "Z"
 *
 * Example output:
 * - "14:32:10.123"
 *
 * Design considerations:
 * - Lightweight and deterministic
 * - Suitable for logging and event timestamps
 * - Can be replaced by custom providers if needed
 *
 * @class NodeDatetimeProvider
 * @implements DatetimeProvider
 */
export class NodeDatetimeProvider implements DatetimeProvider {
	private constructor() { }

	public static create(): NodeDatetimeProvider {
		return new NodeDatetimeProvider();
	}

	/**
	 * Get current timestamp using Node.js Date API.
	 *
	 * @returns number - Current time in milliseconds
	 */
	now() {
		return Date.now();
	}

	/**
	 * Format a timestamp into a time string.
	 *
	 * Format:
	 * - ISO string → extract time portion → remove "Z"
	 *
	 * @param timestamp - Time in milliseconds
	 * @returns string - Formatted time (HH:mm:ss.sss)
	 */
	public format(timestamp: number): string {
		const d = new Date(timestamp);
		if (Number.isNaN(d.getTime())) return "";

		const hours = String(d.getHours()).padStart(2, "0");
		const minutes = String(d.getMinutes()).padStart(2, "0");
		const seconds = String(d.getSeconds()).padStart(2, "0");
		const milliseconds = String(d.getMilliseconds()).padStart(3, "0");

		return `${hours}:${minutes}:${seconds}.${milliseconds}`;
	}
}
