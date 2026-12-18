// NOTE: Builders Role
// - Builders run before the event system exists: static checks (builtin/custom collisions, structure) happen here, before any merge, and fail with CoreError
// - EventsBuilder checks key/name invariants, duplicates with builtins and the reserved "core." namespace
// - EventsBuilder also builds the declaration indexes (byName, byKind, byPhase, byLevel)
// - EventsManager only keeps the runtime history and its own indexes
// - Open question (RFC-0002, not planned): keep builtins and customs separate for the whole runtime instead of merging them

import { BUILTIN_EVENTS } from "@data";
import { CoreError, CoreHelpers } from "@helpers";
import { CoreEventKind, CoreEventPhase, CoreLevel, CoreEventsShape, CoreEventsShapeDecl } from "@types";

/**
 * buildEvents
 *
 * Merges built-in events with user-defined custom events.
 *
 * Lifecycle position:
 * - executed during `CLI.init()` static bootstrap
 * - runs before managers exist
 * - cannot rely on the core event system yet
 * - therefore reports failures through `CoreError` only
 *
 * Responsibilities:
 * - Prevent overriding of built-in events
 * - Perform shallow merge
 * - Preserve strong typing via intersection
 *
 * Non-responsibilities:
 * - No runtime guarantees: the runtime history and its indexes belong to EventsManager
 *
 * Architectural note:
 * - unlike the other builders, this one is expected to remain relevant longer
 *   because events are the first real runtime brick of the core
 *
 * @template TCustom - Custom events shape
 * @param custom - Optional custom events definition
 *
 * @throws CoreError if a custom event overrides a built-in event
 *
 * @returns Merged events dictionary (builtins + custom)
 */
export function buildEvents<TCustom extends CoreEventsShape = {}>(custom?: TCustom): CoreEventsShapeDecl<TCustom> {
	/**
	 * Prevent override of built-in events.
	 *
	 * Invariant:
	 * - Built-in events are immutable and cannot be shadowed
	 * - 'core.' namespace is reserved for internal events
	 */
	const keyIndex = new Set<string>();
	const indexes = {
		byName: {} as Record<string, string>,
		byKind: {
			0: [],
			1: []
		} as Record<CoreEventKind, string[]>,
		byPhase: {
			0: [],
			1: [],
			2: [],
			3: [],
			4: [],
			5: [],
			6: [],
			7: [],
			8: []
		} as Record<CoreEventPhase, string[]>,
		byLevel: {
			0: [],
			1: [],
			2: [],
			3: [],
			4: [],
			5: []
		} as Record<CoreLevel, string[]>
	}
	// 1. index builtins
	for (const [key, evt] of Object.entries(BUILTIN_EVENTS) as [
		keyof typeof BUILTIN_EVENTS,
		(typeof BUILTIN_EVENTS)[keyof typeof BUILTIN_EVENTS]
	][]) {

		/**
		 * Builtin key/name invariant.
		 */
		const expected = CoreHelpers.isValidRuntimeName(
			key as string,
			true
		);

		if (expected !== evt.name) {
			throw new CoreError(
				'eventsInvalidKey',
				`Builtin event "${String(key)}" does not match runtime name "${evt.name}"\n Expected: ${expected}`
			);
		}

		keyIndex.add(key as string);
		indexes.byName[evt.name] = key;
		indexes.byKind[evt.kind].push(key);
		indexes.byPhase[evt.phase].push(key);
		indexes.byLevel[evt.level].push(key);
	}

	if (custom) {
		// 2. validate customs
		for (const key in custom) {
			const evt = custom[key];
			if (!evt) continue;

			const { name } = evt;
			/**
			 * Custom key/name invariant.
			 */
			const expected = CoreHelpers.isValidRuntimeName(
				key,
				false
			);

			if (expected !== name) {
				throw new CoreError(
					'eventsInvalidKey',
					`Custom event "${key}" does not match runtime name "${name}"\n Expected: ${expected}`
				);
			}

			// 🔒 Builtin Key collision
			if (keyIndex.has(key)) {
				throw new CoreError(
					'eventsDuplicateKey',
					`Event key "${key}" already exists`
				);
			}

			// 🔒 Builtin Name collision
			if (indexes.byName[name]) {
				throw new CoreError(
					'eventsDuplicateName',
					`Event name "${name}" already exists`
				);
			}

			// 🔒 Reserved namespace
			if (name.startsWith('core.')) {
				throw new CoreError(
					'eventsReservedNamespace',
					`Event "${key}" cannot use reserved namespace 'core.'`
				);
			}

			// register
			keyIndex.add(key);
			indexes.byName[evt.name] = key;
			indexes.byKind[evt.kind].push(key);
			indexes.byPhase[evt.phase].push(key);
			indexes.byLevel[evt.level].push(key);
		}
	}

	/**
	 * Merge built-in and custom events.
	 *
	 * NOTE: Built-in overrides are rejected above; the spread order does not protect them.
	 */
	const merged = {
		...BUILTIN_EVENTS,
		...(custom ?? {})
	} as const;

	const shape: CoreEventsShapeDecl<TCustom> = {
		list: merged as typeof BUILTIN_EVENTS & TCustom,
		indexes
	} as const;

	/**
	 * Type assertion ensures:
	 * - Built-in events are always present
	 * - Custom events are merged with correct typing
	 */
	return shape;
}

