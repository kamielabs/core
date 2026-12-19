import { ChannelsManagerContext } from "@contexts";
import { FinalChannels } from "@data";
import { CoreError } from "@helpers";
import {
	ChannelName,
	CoreChannelsShape,
	ConsoleOutputOptions,
	ConsoleOutputValue,
	OutputContent,
	CoreLevel,
	CoreLevelLabel,
	CoreEventReplayPolicyLabel,
	CoreEventScope,
	CoreEventScopeLabel,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	OutputEventFilter,
	OutputEventSelection,
	OutputListener,
	OutputListenerHandler,
	OutputListenerStore,
	RegisterOutputListenerOptions,
	RuntimeAppShape,
	RuntimeCoreEvent,
	SetOutputListenerOptions
} from "@types";

export class ChannelsManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {
	private readonly _ctx: ChannelsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	private readonly _channels: FinalChannels<TChannels>;

	/**
	 * One system listener definition per channel.
	 */
	private readonly _systemListeners: OutputListenerStore<TChannels> = new Map();

	/**
	 * One runtime listener definition per channel.
	 *
	 * A runtime listener takes exclusive precedence over the system listener
	 * registered on the same channel, regardless of its output filters.
	 */
	private readonly _runtimeListeners: OutputListenerStore<TChannels> = new Map();

	private constructor(
		ctx: ChannelsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		channels: FinalChannels<TChannels>
	) {
		this._ctx = ctx;
		this._channels = channels;
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends EffectiveGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: ChannelsManagerContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
		channels: FinalChannels<TChannels>
	): ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new ChannelsManager(
			ctx,
			channels
		);
	}

	// -----------------------------------------------------
	// PUBLIC DATA
	// -----------------------------------------------------

	public get(): FinalChannels<TChannels> {
		return this._channels;
	}

	// -----------------------------------------------------
	// CHANNELS
	// -----------------------------------------------------

	private _resolveChannel(channel?: ChannelName<TChannels>): ChannelName<TChannels> {
		return (channel ?? "default") as ChannelName<TChannels>;
	}

	private _getChannelNames(): ChannelName<TChannels>[] {
		return Object.keys(
			this._channels
		) as ChannelName<TChannels>[];
	}

	// -----------------------------------------------------
	// EVENT FILTER
	// -----------------------------------------------------

	private _resolveEventFilter(events?: OutputEventSelection<TEvents>): OutputEventFilter {
		if (events === undefined || events === "*") {
			return "*";
		}

		const selectors = Array.isArray(events)
			? events
			: [events];

		if (selectors.length === 0) {
			return "*";
		}

		const names = new Set<string>();

		for (const selector of selectors) {
			const name = this._ctx.events.selectorToName(selector);

			/**
			 * A wildcard selector inside an explicit list still means that the
			 * listener accepts every event.
			 */
			if (name === null) {
				return "*";
			}

			names.add(name);
		}

		return names.size > 0
			? names
			: "*";
	}

	private _acceptsOutput(
		listener: OutputListener,
		content: OutputContent
	): boolean {
		if (listener.level !== undefined && content.level < listener.level) {
			return false;
		}

		if (!("kind" in content)) {
			return true;
		}

		const event = content;

		if (
			event.level < CoreLevel.warning
			&& event.scope < listener.scope
		) {
			return false;
		}

		if (listener.events !== "*" && !listener.events.has(event.name)) {
			return false;
		}

		return true;
	}

	// -----------------------------------------------------
	// STORE PRIMITIVES
	// -----------------------------------------------------

	private _registerOutputListener(
		store: OutputListenerStore<TChannels>,
		handler: OutputListenerHandler,
		options: RegisterOutputListenerOptions<TEvents, TChannels> = {}
	): ChannelName<TChannels> {
		const channel = this._resolveChannel(options.channel);

		// Info and higher outputs always reach a listener.
		if (options.level !== undefined && options.level > CoreLevel.info) {
			throw new CoreError(
				"channelsInvalidListenerLevel",
				`Listener level on channel "${channel}" must be trace, debug or info (got ${CoreLevel[options.level]})`
			);
		}

		const listener: OutputListener = {
			handler,
			events:
				this._resolveEventFilter(
					options.events
				),
			...(options.level !== undefined
				? {
					level: options.level
				}
				: {}),
			scope: options.scope ?? CoreEventScope.app
		};

		/**
		 * Map.set() intentionally replaces the previous listener definition on
		 * the same channel.
		 */
		store.set(channel, listener);

		return channel;
	}

	private _offOutputListener(
		store: OutputListenerStore<TChannels>,
		channel: ChannelName<TChannels>
	): boolean {
		return store.delete(channel);
	}

	/**
	 * Resolve the active listener registered on a channel.
	 *
	 * A runtime listener takes exclusive precedence over
	 * the system listener registered on the same channel.
	 */
	private _resolveActiveOutputListener(
		channel: ChannelName<TChannels>
	): OutputListener | undefined {
		return this._runtimeListeners.get(channel)
			?? this._systemListeners.get(channel);
	}

	// -----------------------------------------------------
	// CORE REGISTRATION API
	// -----------------------------------------------------

	/**
	 * Register or replace a system output listener on one channel.
	 */
	public registerSystemListener(
		handler: OutputListenerHandler,
		options: RegisterOutputListenerOptions<TEvents, TChannels> = {}
	): ChannelName<TChannels> {
		return this._registerOutputListener(
			this._systemListeners,
			handler,
			options
		);
	}

	/**
	 * Register or replace a runtime output listener on one channel.
	 *
	 * This method is intentionally private: hook consumers use
	 * setOutputListener(), which exposes labelled options.
	 */
	private registerRuntimeListener(
		handler: OutputListenerHandler,
		options: RegisterOutputListenerOptions<TEvents, TChannels> = {}
	): ChannelName<TChannels> {
		return this._registerOutputListener(
			this._runtimeListeners,
			handler,
			options
		);
	}

	/**
	 * Remove a system listener by channel.
	 */
	public offSystemListener(
		channel?: ChannelName<TChannels>
	): boolean {
		return this._offOutputListener(
			this._systemListeners,
			this._resolveChannel(channel)
		);
	}

	/**
	 * Remove a runtime listener by channel.
	 */
	private offRuntimeListener(
		channel?: ChannelName<TChannels>
	): boolean {
		return this._offOutputListener(
			this._runtimeListeners,
			this._resolveChannel(channel)
		);
	}

	// -----------------------------------------------------
	// TOOLS API
	// -----------------------------------------------------

	/**
	 * Register or replace the runtime output listener bound to one channel.
	 *
	 * ToolsService must expose this method through a direct binding only. All
	 * label conversion, selector resolution and replay behavior belongs here.
	 */
	public async setOutputListener(
		handler: OutputListenerHandler,
		options: SetOutputListenerOptions<TEvents, TChannels> = {}
	): Promise<void> {
		const channel = this.registerRuntimeListener(
			handler,
			{
				channel: options.channel,
				level:
					options.level !== undefined
						? CoreLevelLabel[options.level]
						: undefined,
				scope:
					options.scope !== undefined
						? CoreEventScopeLabel[options.scope]
						: undefined,
				events:
					options.events
			}
		);

		const replay = options.replayPastEvents ?? "none";

		if (replay === "none") {
			return;
		}

		await this._replayOutputListener(channel, replay);
	}

	/**
	 * Remove one runtime listener override.
	 *
	 * The system listener registered on the same channel becomes active again.
	 */
	public unsetOutputListener(
		channel?: ChannelName<TChannels>
	): boolean {
		return this.offRuntimeListener(channel);
	}

	/**
	 * Remove every runtime listener override.
	 */
	public resetOutputListeners(): void {
		this._runtimeListeners.clear();
	}

	// -----------------------------------------------------
	// REPLAY
	// -----------------------------------------------------

	private async _replayOutputListener(
		channel: ChannelName<TChannels>,
		replay: keyof typeof CoreEventReplayPolicyLabel
	): Promise<void> {
		const listener = this._runtimeListeners.get(channel);

		if (listener === undefined) {
			return;
		}

		/**
		 * Select historical candidates by replay policy only. Listener eligibility
		 * is evaluated by the same predicate as live dispatch.
		 */
		const historicalEvents = this._ctx.events.getFilteredEvents({
			level: null,
			scope: null,
			channel: replay === "missing" ? channel : null,
			dispatched: replay === "missing" ? false : null
		});


		for (const runtimeEvent of historicalEvents) {
			if (!this._acceptsOutput(listener, runtimeEvent)) {
				continue;
			}
			await this._deliverOutput(listener, runtimeEvent, channel);

		}
	}

	// -----------------------------------------------------
	// CONSOLE API
	// -----------------------------------------------------

	public consoleTrace(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.trace, options);
	}

	public consoleDebug(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.debug, options);
	}

	public consoleInfo(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.info, options);
	}

	public consoleLog(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this.consoleInfo(content, options);
	}

	public consoleWarn(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.warning, options);
	}

	public consoleError(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.error, options);
	}

	public consoleFatal(
		content: ConsoleOutputValue,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchConsole(content, CoreLevel.fatal, options);
	}

	// -----------------------------------------------------
	// OUTPUT DISPATCH
	// -----------------------------------------------------

	/**
	 * Stamp a console output once, at emission, then dispatch it.
	 * Every channel receiving the same call sees the same timestamp
	 * and the same prefix choice.
	 */
	private _dispatchConsole(
		content: ConsoleOutputValue,
		level: CoreLevel,
		options?: ConsoleOutputOptions<TChannels>
	): Promise<void> {
		return this._dispatchContent(
			{
				content,
				level,
				ts: this._ctx.providers.datetime.now(),
				prefix: options?.prefix ?? true
			},
			options?.channel
		);
	}

	public dispatchEvent(event: RuntimeCoreEvent<string>): Promise<void> {
		return this._dispatchContent(event);
	}

	/**
	 * Dispatch to declared destinations, in declaration order, default last.
	 * An omitted selection broadcasts; an empty selection dispatches nowhere.
	 */
	private async _dispatchContent(
		content: OutputContent,
		selection?: ConsoleOutputOptions<TChannels>["channel"]
	): Promise<void> {
		const defaultChannel = "default" as ChannelName<TChannels>;
		const channels = this._getChannelNames().filter(channel =>
			selection === undefined
			|| (typeof selection === "string"
				? channel === selection
				: selection.includes(channel))
		);

		for (const channel of channels) {
			if (channel !== defaultChannel) {
				await this._dispatchContentToChannel(content, channel);
			}
		}

		if (channels.includes(defaultChannel)) {
			await this._dispatchContentToChannel(content, defaultChannel);
		}
	}

	/**
	 * Resolve the active listener and deliver accepted output.
	 *
	 * Rejected output is discarded without falling back
	 * to another listener on the same channel.
	 */
	private async _dispatchContentToChannel(
		content: OutputContent,
		channel: ChannelName<TChannels>
	): Promise<void> {
		const listener = this._resolveActiveOutputListener(channel);

		if (listener === undefined || !this._acceptsOutput(listener, content)) {
			return;
		}

		await this._deliverOutput(listener, content, channel);
	}

	/**
	 * Deliver to the selected listener. Only events carry dispatch history.
	 * Undefined means no additional native rendering, not a fallback request.
	 */
	private async _deliverOutput(
		listener: OutputListener,
		content: OutputContent,
		channel: ChannelName<TChannels>
	): Promise<void> {
		const output = await listener.handler(content);

		if ("kind" in content) {
			content.dispatched[channel] = true;
		}

		this._dispatchOutput(output, content.level);
	}

	/**
	 * Native console rendering for listener-rendered output.
	 *
	 * Event control flow remains owned by EventsManager. In particular, this
	 * method never throws solely because the event level is error or fatal.
	 */
	private _dispatchOutput(
		output: string | undefined,
		level: CoreLevel
	): void {

		if (output === undefined) {
			return;
		}

		switch (level) {
			case CoreLevel.trace:
			case CoreLevel.debug:
				console.debug(output);
				return;

			case CoreLevel.info:
				console.info(output);
				return;

			case CoreLevel.warning:
				console.warn(output);
				return;

			case CoreLevel.error:
			case CoreLevel.fatal:
				console.error(output);
				return;
		}
	}
}

