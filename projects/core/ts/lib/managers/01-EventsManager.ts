import { EventsManagerContext } from "@contexts";
import { BUILTIN_EVENTS, BuiltinEvents, FinalEvents } from "@data";
import { CoreEventError } from "@helpers";
import {
	CoreEventKind,
	CoreEventKindLabel,
	CoreLevel,
	CoreLevelLabel,
	CoreEventOrigin,
	CoreEventOriginLabel,
	CoreEventPhase,
	CoreEventPhaseLabel,
	CoreChannelsShape,
	CoreEventScope,
	CoreEventScopeLabel,
	CoreEventsShape,
	CoreEventsShapeDecl,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	EmitOptionsForEvent,
	EmitOptionsForKey,
	EventDictKey,
	EventFlowListener,
	EventKeysByKindAndLevel,
	EventKeysByLevel,
	EventListener,
	EventSelector,
	LiveCoreEventsDict,
	RuntimeAppShape,
	RuntimeCoreEvent,
	RuntimeCoreMessageEvent,
	RuntimeCoreSignalEvent,
	RuntimeEventFilters,
	TerminalEventKeys,
	TerminalMessageKeys,
	TerminalSignalKeys,
	CoreTextsShape,
	CoreEventI18nKey,
	CoreEventDeclaration,
} from "@types";

// TODO: V0.1: Polish the entire class: remove the builtins hook methods for old builtin stages and their caller method
// TODO: V0.1: ! Careful ! this class is complex it stores the full event capacity system with listeners, auto exec, auto quit on error/fatal
// TODO: V0.1: Review the full class and deps for validating v0.1

type RuntimeEventGeneratedFields = "count" | "id" | "ts" | "dispatched" | "origin";

type RuntimeEventPayload<Name extends string> =
	| Omit<RuntimeCoreSignalEvent<Name>, RuntimeEventGeneratedFields>
	| Omit<RuntimeCoreMessageEvent<Name>, RuntimeEventGeneratedFields>;

/**
 * EventsManager (internal layer)
 *
 * Core responsibilities:
 * - Store and index runtime events
 * - Manage listeners (system / flow / runtime)
 * - Provide low-level primitives for event dispatching
 * - Enforce core event semantics (message/signal, terminal levels, flow triggers)
 *
 * Architecture:
 * - Event definitions (dict) are immutable
 * - Runtime state (live) is mutable and indexed
 * - Events are active runtime primitives, not passive logs
 *
 * Listener layers:
 * - flow     → runtime orchestration listeners used by FED engines
 *
 * Event model:
 * - `signal` events carry raw `details` and do not require i18n
 * - `message` events carry `values` and are i18n-capable
 * - `trace` / `debug` / `info` / `warning` are informative or observability-oriented
 * - `error` / `fatal` are terminal and stop script execution after dispatch
 * - `trigger: true` enables flow dispatch only when the selected engine is `fed`
 * - terminal events are never used as flow-control events
 *
 * Wildcard strategy:
 * - "*" listeners stored separately for performance
 *
 * Channel strategy:
 * - passive listeners may be grouped by channel
 * - runtime listeners override system listeners on the same channel
 * - this allows developer outputs to replace builtin outputs without mutating core wiring
 *
 * WARNING:
 * - This is a critical core component
 * - Must remain deterministic and side-effect controlled
 */
export class EventsManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private readonly _ctx: EventsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	private _emitCounter: number = 0;
	private _events: CoreEventsShapeDecl<TEvents>;
	private _live: LiveCoreEventsDict;

	/**
	 * Listener stores by event.name
	 */
	private _flowListeners: Map<string, EventFlowListener[]> = new Map();

	/**
	 * Wildcard listeners ("*")
	 */
	private _flowWildcardListeners: EventFlowListener[] = [];

	/**
	 * Initialize EventsManager
	 *
	 * - Injects event dictionary (builtins + custom)
	 * - Initializes runtime storage and indexes
	 * - Freezes event definitions
	 */
	private constructor(
		ctx: EventsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		events: CoreEventsShapeDecl<TEvents>,
	) {
		this._ctx = ctx;
		this._events = events;
		this._live = {
			list: [],
			byId: {},
			index: {
				byKind: {},
				byLevel: {},
				byPhase: {},
				byOrigin: {},
				byScope: {}
			}
		} satisfies LiveCoreEventsDict;
		this.init();
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: EventsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		events: CoreEventsShapeDecl<TEvents>,
	): EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new EventsManager(ctx, events);
	}

	// This init is not async because it has to be executed during constructor phase
	/**
	 * Finalize manager initialization.
	 *
	 * Event definitions are frozen immediately because the core event registry is
	 * part of the runtime truth consumed by every other manager.
	 */
	private init() {
		this._freezeEvents();
	}

	/**
	 * Freeze the final event dictionary once the manager is constructed.
	 */
	private _freezeEvents() {
		this._events = this._ctx.helpers.core.deepFreeze(this._events);
	}

	public getDict(): CoreEventsShapeDecl<TEvents> {
		return this._events;
	}

	// public getChannels(): FinalChannels<TChannels> {
	// 	return this._channels;
	// }

	public getEvents(): FinalEvents<TEvents> {
		return this._events.list;
	}

	private _getLive(): LiveCoreEventsDict {
		return this._live;
	}

	public getLive(): Readonly<LiveCoreEventsDict> {
		const live = this._ctx.helpers.core.deepClone(this._live);
		this._ctx.helpers.core.deepFreeze(live);
		return live;
	}

	/**
	 * Index event into lookup structures
	 */
	private _index<Name extends string>(
		event: RuntimeCoreEvent<Name>,
		state: LiveCoreEventsDict
	) {
		this._push(state.index.byKind, event.kind, event);
		this._push(state.index.byPhase, event.phase, event);
		this._push(state.index.byLevel, event.level, event);
		this._push(state.index.byOrigin, event.origin, event);
		this._push(state.index.byScope, event.scope, event);
	}

	/**
	 * Push event ID into index bucket
	 */
	private _push<K extends CoreEventKind | CoreLevel | CoreEventPhase | CoreEventOrigin | CoreEventScope, Name extends string>(
		map: Partial<Record<K, string[]>>,
		key: K,
		event: RuntimeCoreEvent<Name>
	) {
		map[key] ??= [];
		map[key].push(event.id);
	}

	/**
	 * Resolve event IDs into runtime events
	 */
	private _resolveIds(ids: string[]): RuntimeCoreEvent<string>[] {
		const byId = this._getLive().byId;
		const out: RuntimeCoreEvent<string>[] = [];

		for (const id of ids) {
			const e = byId[id];
			if (e) out.push(e);
		}

		return out;
	}

	/**
	 * Create and register runtime event
	 */
	private _createEvent<
		Name extends string,
	>(payload: RuntimeEventPayload<Name>): RuntimeCoreEvent<Name> {

		const isBuiltin = Object.values(BUILTIN_EVENTS).some(
			(evt) => payload.name === evt.name,
		);
		const event: RuntimeCoreEvent<Name> = {
			...payload,
			count: this._emitCounter++,
			id: this._ctx.providers.id.generate(),
			ts: this._ctx.providers.datetime.now(),
			dispatched: {},
			origin: isBuiltin ? CoreEventOrigin.core : CoreEventOrigin.app,
		};

		this._live.list.push(event);
		this._live.byId[event.id] = event;
		this._index(event, this._live);

		return event;
	}

	/**
	 * Get event IDs by kind
	 */
	private _getIdsByKind(kind: CoreEventKind): string[] {
		return this._getLive().index.byKind[kind] ?? [];
	}

	/**
	 * Get event IDs by phase
	 */
	private _getIdsByPhase(phase: CoreEventPhase): string[] {
		return this._getLive().index.byPhase[phase] ?? [];
	}

	/**
	 * Get event IDs by level
	 */
	private _getIdsByLevel(level: CoreLevel): string[] {
		return this._getLive().index.byLevel[level] ?? [];
	}

	/**
	 * Get event IDs by scope
	 */
	private _getIdsByScope(scope: CoreEventScope): string[] {
		return this._getLive().index.byScope[scope] ?? [];
	}

	/**
	 * Get event IDs by origin
	 */
	private _getIdsByOrigin(origin: CoreEventOrigin): string[] {
		return this._getLive().index.byOrigin[origin] ?? [];
	}

	private _intersectIds(current: string[] | null, next: string[]): string[] {
		if (current === null) {
			return [...next];
		}

		const nextSet = new Set(next);

		return current.filter((id) => {
			return nextSet.has(id);
		});
	}

	public getFilteredEvents(
		{
			kind = null,
			phase = null,
			level = null,
			minLevel = null,
			scope = null,
			minScope = null,
			origin = null,
			nameContains = null,
			channel,
			dispatched = null,
		}: RuntimeEventFilters<TChannels> = {},
	): RuntimeCoreEvent<string>[] {
		let ids: string[] | null = null;

		const kindKey = kind !== null ? CoreEventKindLabel[kind] : null;
		const phaseKey = phase !== null ? CoreEventPhaseLabel[phase] : null;
		const levelKey = level !== null ? CoreLevelLabel[level] : null;
		const scopeKey = scope !== null ? CoreEventScopeLabel[scope] : null;
		const originKey = origin !== null ? CoreEventOriginLabel[origin] : null;

		if (kindKey !== null) {
			ids = this._intersectIds(
				ids,
				this._getIdsByKind(kindKey),
			);
		}

		if (phaseKey !== null) {
			ids = this._intersectIds(
				ids,
				this._getIdsByPhase(phaseKey),
			);
		}

		if (levelKey !== null) {
			ids = this._intersectIds(
				ids,
				this._getIdsByLevel(levelKey),
			);
		}

		if (scopeKey !== null) {
			ids = this._intersectIds(
				ids,
				this._getIdsByScope(scopeKey),
			);
		}

		if (originKey !== null) {
			ids = this._intersectIds(
				ids,
				this._getIdsByOrigin(originKey),
			);
		}

		let events =
			ids === null
				? [...this._getLive().list]
				: this._resolveIds(ids);

		if (minLevel !== null) {
			const minimum = CoreLevelLabel[minLevel];

			events = events.filter(
				(event) => event.level >= minimum,
			);
		}

		if (minScope !== null) {
			const minimum = CoreEventScopeLabel[minScope];

			events = events.filter(
				(event) => event.scope >= minimum,
			);
		}

		if (nameContains !== null) {
			events = events.filter(
				(event) => event.name.includes(nameContains),
			);
		}

		if (
			channel !== undefined &&
			dispatched !== null
		) {
			events = events.filter((event) => {
				const wasDispatched =
					event.dispatched[channel as string] === true;

				return wasDispatched === dispatched;
			});
		}

		events.sort((a, b) => a.count - b.count);

		return events;
	}
	/**
	 * Resolve a public selector to a concrete runtime event name.
	 *
	 * `*` is preserved as a wildcard sentinel and therefore resolves to `null`.
	 */
	private _selectorToName(
		key: EventSelector<TEvents>
	): string | null {
		if (key === "*") return null;

		const evt = this.getEvents()[key];
		return evt?.name ?? null;
	}

	public selectorToName(
		key: EventSelector<TEvents>
	): string | null {
		if (key === "*") return null;

		const evt = this.getEvents()[key];
		return evt?.name ?? null;
	}

	/**
	 * Register listener against a resolved event name or wildcard bucket.
	 *
	 * The listener family is preserved through the generic parameter so flow and
	 * passive output listeners never get mixed in internal stores.
	 */
	private _registerResolvedListener<T extends EventListener<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>>(
		store: Map<string, T[]>,
		wildcardStore: T[],
		name: string | null,
		handler: T
	) {
		if (name === null) {
			wildcardStore.push(handler);
			return;
		}

		if (!store.has(name)) {
			store.set(name, []);
		}

		store.get(name)!.push(handler);
	}

	/**
	 * Remove listener from a resolved event name or wildcard bucket.
	 *
	 * The listener family is preserved through the generic parameter so removal
	 * stays aligned with the corresponding internal store.
	 */
	private _offResolvedListener<T extends EventListener<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>>(
		store: Map<string, T[]>,
		wildcardStore: T[],
		name: string | null,
		handler: T
	) {
		if (name === null) {
			const index = wildcardStore.indexOf(handler);
			if (index !== -1) wildcardStore.splice(index, 1);
			return;
		}

		const list = store.get(name);
		if (!list) return;

		const index = list.indexOf(handler);
		if (index !== -1) {
			list.splice(index, 1);
		}
	}

	/**
	 * Register one-time listener
	 *
	 * The listener unregisters itself on first execution while preserving the
	 * original listener shape, including channel binding for passive output
	 * listeners when one exists.
	 */
	private _onceResolvedListener<Listener extends EventListener<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>>(
		register: (name: string | null, handler: Listener) => void,
		off: (name: string | null, handler: Listener) => void,
		name: string | null,
		handler: Listener
	) {
		const outputListenerCtx = { translate: this._ctx.i18n.trEvent.bind(this._ctx.i18n) }
		const wrapper: Listener = {
			handler: async (event: RuntimeCoreEvent<string>) => {
				off(name, wrapper);
				await handler.handler(event, outputListenerCtx);
			},
			...(("channel" in handler && handler.channel !== undefined)
				? { channel: handler.channel }
				: {})
		} as Listener;
		register(name, wrapper);
	}

	/**
	 * Register flow listener
	 */
	private _registerFlowResolvedListener(name: string | null, handler: EventFlowListener) {
		this._registerResolvedListener(
			this._flowListeners,
			this._flowWildcardListeners,
			name,
			handler
		);
	}

	/**
	 * Remove flow listener
	 */
	private _offFlowResolvedListener(name: string | null, handler: EventFlowListener) {
		this._offResolvedListener(
			this._flowListeners,
			this._flowWildcardListeners,
			name,
			handler
		);
	}

	/**
	 * Register a flow-level listener
	 *
	 * Used by FED engines to orchestrate runtime lifecycle from events carrying
	 * `trigger: true`.
	 */
	public registerFlowListener<K extends EventDictKey<TEvents>>(
		key: K,
		handler: EventFlowListener
	): void;
	public registerFlowListener(
		key: "*",
		handler: EventFlowListener
	): void;
	public registerFlowListener(
		key: EventSelector<TEvents>,
		handler: EventFlowListener
	): void {
		const name = this._selectorToName(key);
		this._registerFlowResolvedListener(name, handler);
	}

	/**
	 * Remove flow-level listener
	 */
	public offFlowListener<K extends EventDictKey<TEvents>>(
		key: K,
		handler: EventFlowListener
	): void;
	public offFlowListener(
		key: "*",
		handler: EventFlowListener
	): void;
	public offFlowListener(
		key: EventSelector<TEvents>,
		handler: EventFlowListener
	): void {
		const name = this._selectorToName(key);
		this._offFlowResolvedListener(name, handler);
	}

	/**
	 * Register a one-time flow listener
	 */
	public onceFlowListener<K extends EventDictKey<TEvents>>(
		key: K,
		handler: EventFlowListener
	): void;
	public onceFlowListener(
		key: "*",
		handler: EventFlowListener
	): void;
	public onceFlowListener(
		key: EventSelector<TEvents>,
		handler: EventFlowListener
	): void {
		const name = this._selectorToName(key);
		this._onceResolvedListener<EventFlowListener>(
			this._registerFlowResolvedListener.bind(this),
			this._offFlowResolvedListener.bind(this),
			name,
			handler
		);
	}

	/**
	 * Simple dispatch (no channel logic)
	 *
	 * Used for flow listeners only.
	 *
	 * Unlike passive listeners, flow listeners are not channelized because they
	 * participate in engine orchestration rather than output replacement.
	 */
	private async _dispatchListeners(
		runtimeEvent: RuntimeCoreEvent<string>,
		store: Map<string, EventFlowListener[]>,
		wildcardStore: EventFlowListener[]
	) {
		const handlers = store.get(runtimeEvent.name) ?? [];
		const allHandlers = [...handlers, ...wildcardStore];

		for (const handler of allHandlers) {
			await handler.handler(runtimeEvent);
		}
	}

	/**
	 * Core emit pipeline
	 *
	 * Steps:
	 * 1. Create runtime event
	 * 2. Inject payload (details / values)
	 * 3. Dispatch passive listeners with channel override semantics
	 * 4. Dispatch flow listeners only when engine is `fed` and `trigger === true`
	 * 5. Handle terminal events
	 *
	 * Terminal rule:
	 * - `error` and `fatal` never participate in flow dispatch
	 */
	private async _emit<K extends keyof FinalEvents<TEvents>>(
		key: K,
		options?: EmitOptionsForKey<FinalEvents<TEvents>, K>
	): Promise<RuntimeCoreEvent<string> | undefined> {


		const evt = this.getEvents()[key];
		if (!evt) this.throw('runtimeMissingEvent', {
			details: [`Unknown key: ${key as string}`]
		});

		const { template: _template, ...declaration } = evt as CoreEventDeclaration<string>;
		const values = options?.values;
		const details = options?.details;

		const runtimeEvent = this._createEvent(
			declaration.kind === CoreEventKind.message
				? {
					...declaration,
					message: this._ctx.i18n.trEvent(
						String(key) as CoreEventI18nKey<TEvents>,
						values === undefined ? undefined : { values }
					),
					...(values === undefined ? {} : { values })
				}
				: {
					...declaration,
					...(details === undefined ? {} : { details })
				}
		);


		await this._ctx.channels.dispatchEvent(runtimeEvent);

		const terminal =
			runtimeEvent.level === CoreLevel.error
			|| runtimeEvent.level === CoreLevel.fatal;

		if (!terminal && this._ctx.settings.engine === "fed" && evt.trigger === true) {
			await this._dispatchListeners(
				runtimeEvent,
				this._flowListeners,
				this._flowWildcardListeners
			);
		}

		return runtimeEvent;

	}

	/**
	 * Emit builtin non-terminal events reserved for the core.
	 */
	public async emit<
		K extends EventKeysByLevel<BuiltinEvents, CoreLevel.trace | CoreLevel.debug | CoreLevel.info>
	>(
		key: K,
		options?: EmitOptionsForKey<BuiltinEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForKey<FinalEvents<TEvents>, K> | undefined);
	}
	public async warn<
		K extends EventKeysByLevel<BuiltinEvents, CoreLevel.warning>
	>(
		key: K,
		options?: EmitOptionsForKey<BuiltinEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForKey<FinalEvents<TEvents>, K> | undefined);
	}
	/**
	 * Emit builtin terminal event and terminate execution.
	 *
	 * The trailing `throw` is only a TypeScript `never` guard. Runtime
	 * termination is driven by the terminal event pipeline itself.
	 */
	public throw<
		K extends TerminalEventKeys<BuiltinEvents>
	>(
		key: K,
		options?: EmitOptionsForKey<BuiltinEvents, K>
	): never {

		throw new CoreEventError(
			String(key),
			async () => {
				await this._emit(key, options as EmitOptionsForKey<FinalEvents<TEvents>, K> | undefined);
			},
			1
		);

	}

	public signalThrow<
		K extends TerminalSignalKeys<TEvents>
	>(
		key: K,
		options?: EmitOptionsForEvent<TEvents[K]> | undefined
	): never {
		throw new CoreEventError(
			String(key),
			async () => {
				await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined);
			},
			1
		);
	}
	public messageThrow<
		K extends TerminalMessageKeys<TEvents>
	>(
		key: K,
		options?: EmitOptionsForEvent<TEvents[K]> | undefined
	): never {
		throw new CoreEventError(
			String(key),
			async () => {
				await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined);
			},
			1
		);
	}

	/**
	 * Emit custom non-terminal signal events.
	 */
	public async signalTrace<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.signal, CoreLevel.trace>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async signalDebug<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.signal, CoreLevel.debug>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async signalInfo<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.signal, CoreLevel.info>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async signalWarn<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.signal, CoreLevel.warning>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}
	/**
	 * Emit custom non-terminal message events.
	 */
	public async messageTrace<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.message, CoreLevel.trace>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async messageDebug<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.message, CoreLevel.debug>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async messageInfo<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.message, CoreLevel.info>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	public async messageWarn<
		K extends EventKeysByKindAndLevel<TEvents, CoreEventKind.message, CoreLevel.warning>
	>(
		key: K,
		options?: EmitOptionsForKey<TEvents, K>
	) {
		return await this._emit(key, options as EmitOptionsForEvent<TEvents[K]> | undefined)
	}

	/**
	 * Get event by ID
	 */
	public get(id: string): RuntimeCoreEvent<string> | undefined {
		return this.getLive().byId[id];
	}

	/**
	 * Get all runtime events
	 */
	public getAll(): RuntimeCoreEvent<string>[] {
		return this.getLive().list;
	}

	/**
	 * Get events by kind
	 */
	public getEventsByKind(kind: keyof typeof CoreEventKindLabel): RuntimeCoreEvent<string>[] {
		return this._resolveIds(this._getIdsByKind(CoreEventKindLabel[kind]));
	}

	/**
	 * Get events by phase
	 */
	public getEventsByPhase(phase: keyof typeof CoreEventPhaseLabel): RuntimeCoreEvent<string>[] {
		return this._resolveIds(this._getIdsByPhase(CoreEventPhaseLabel[phase]));
	}

	/**
	 * Get events by level
	 */
	public getEventsByLevel(level: keyof typeof CoreLevelLabel): RuntimeCoreEvent<string>[] {
		return this._resolveIds(this._getIdsByLevel(CoreLevelLabel[level]));
	}
}
