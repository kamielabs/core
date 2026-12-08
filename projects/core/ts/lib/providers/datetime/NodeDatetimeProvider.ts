import { DatetimeProvider } from "./DatetimeProvider";

/**
 * Default Node.js implementation of DatetimeProvider.
 *
 * NOTE:
 * - Timestamps are represented in milliseconds since epoch.
 * - Formatting uses the local timezone of the Node.js process.
 * - Formatted timestamps use the fixed HH:mm:ss.sss format.
 * - Invalid timestamps produce an empty string.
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
	 * Formats a timestamp using the local process timezone.
	 *
	 * @param timestamp - Time in milliseconds since epoch.
	 * @returns Local time (HH:mm:ss.sss), or an empty string
	 *          for invalid timestamps.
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
