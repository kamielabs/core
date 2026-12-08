import { IdProvider } from "@providers/id";
import { FsProvider } from "@providers/fs";
import { DatetimeProvider } from "@providers/datetime";
import { ProcessProvider } from "./process";

// NOTE:
// - Node.js is the supported Core runtime.
// - Providers isolate selected technical operations
//   where an abstraction provides concrete value.
// - Direct use of native Node.js APIs remains valid.
// - Complete abstraction of the Node.js runtime
//   is not an architectural requirement.
/**
 * CoreProviders
 *
 * Central interface aggregating all low-level providers used by the core.
 *
 * Purpose:
 * - Abstract access to system-level and utility operations
 * - Decouple core logic from platform-specific implementations
 * - Provide a unified and injectable provider layer through CoreContext
 *
 * Providers overview:
 *
 * - id:
 *   Unique identifier generation
 *   (e.g. ULID or equivalent deterministic ID system)
 *
 * - fs:
 *   Filesystem abstraction layer
 *   (read/write, existence checks, future cross-platform normalization)
 *
 * - datetime:
 *   Date and time utilities
 *   (timestamps, formatting, future deterministic time control)
 *
 * - process:
 *   Process-related utilities
 *   (environment variables, runtime metadata, execution context)
 *
  * Design principles:
 * - Node.js remains the supported runtime.
 * - Abstractions are introduced where they provide concrete value.
 * - Providers can be replaced internally when necessary.
 * - Direct use of native Node.js APIs remains valid.
 *
 * Usage:
 * - Injected into Context
 * - Accessed via ctx.providers.*
 *
 * @interface CoreProviders
 */
export interface CoreProviders {
	id: IdProvider;
	fs: FsProvider;
	datetime: DatetimeProvider;
	process: ProcessProvider;
}
