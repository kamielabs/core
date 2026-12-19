import { format } from "node:util";
import { Context } from "@contexts";
import {
	CoreEventKind,
	CoreLevel,
	CoreEventPhase,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	RuntimeCoreEvent,
	CoreConsoleSettings,
	CoreLevelLabel,
	RuntimeAppShape,
	CoreEventOrigin,
	CoreEventScopeLabel,
	CoreEventScope,
	CoreChannelsShape,
	CoreTextsShape,
	OutputContent
} from "@types";

/**
 * TODO: v0.2.0 — Improve signal formatting (better rendering of `details` array, spacing and structure)
 */

/**
 * CoreConsoleService
 *
 * Default system output service for core events.
 *
 * Responsibilities:
 * - Receive every output of the "default" channel as its system listener (ChannelsManager)
 * - Format events (signals and messages) into human-readable output
 * - Return the formatted text: ChannelsManager writes it with the console method matching the level
 *
	 * Architectural role:
	 * - Acts as the default event consumer for the "default" channel
	 * - Registers itself as the built-in system listener for console output
	 * - Provides immediate feedback during runtime execution
 *
 * Event handling:
 * - Automatically registered as a system listener on "*"
 * - Receives every event and console output of the "default" channel, unless a runtime listener replaces it
 * - Level and scope filtering is applied by ChannelsManager, from console.level and console.scope
 *
 * Event types:
 * - signal:
 *   - Low-level, technical events
 *   - Displayed with name + optional label + details
 *
 * - message:
 *   - User-facing events
 *   - Already translated at emission (EventsManager)
 *
 * Formatting:
 * - Base format: [time] LEVEL PHASE ...
 * - Timestamp via DatetimeProvider
 * - Level and phase are padded for alignment
 * - ANSI colors per level (trace, debug, warning, error, fatal), unless console.colors is false
 *
 * Level filtering:
 * - Done by ChannelsManager with console.level; warning and above are always shown
 *
 * Design principles:
 * - Stateless formatting (no event mutation)
 * - Separation between formatting and printing
 * - Delegation to providers (datetime)
 * - Minimal logic, focused on output only
 *
 * Usage:
 * - Automatically instantiated and registered in context
 * - Not intended for direct use by developers
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export class CoreConsoleService<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
	/**
	 * Minimum event level required for display.
	 */
	private _displayLevel: CoreLevel;
	private _displayScope: CoreEventScope;
	private _settings: CoreConsoleSettings;

	/**
	 * Constructor.
	 *
	 * Registers this service as a system listener for all events ("*").
	 *
	 * @param ctx - Global execution context
	 */
	private constructor(ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>) {
		this._ctx = ctx;

		this._settings = this._ctx.settings.console!;
		this._displayLevel = CoreLevelLabel[this._settings.level!]
		this._displayScope = CoreEventScopeLabel[this._settings.scope!]
		this._ctx.channels.registerSystemListener(this.print, { channel: "default", level: this._displayLevel, scope: this._displayScope, events: "*" });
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
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	): CoreConsoleService<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new CoreConsoleService<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>(ctx);
	}

	public init: () => Promise<void> = async (): Promise<void> => { };


	private _colorize(
		content: string,
		level: CoreLevel
	): string {

		if (!(this._settings.colors ?? true)) {
			return content;
		}

		switch (level) {
			case CoreLevel.trace:
				return `\x1b[90m${content}\x1b[0m`;

			case CoreLevel.debug:
				return `\x1b[36m${content}\x1b[0m`;

			case CoreLevel.warning:
				return `\x1b[33m${content}\x1b[0m`;

			case CoreLevel.error:
				return `\x1b[31m${content}\x1b[0m`;

			case CoreLevel.fatal:
				return `\x1b[41m\x1b[37m${content}\x1b[0m`;

			case CoreLevel.info:
			default:
				return content;
		}
	}

	/**
	 * Format timestamp using DatetimeProvider.
	 */
	private _formatTimestamp(ts: number): string {
		return this._ctx.providers.datetime.format(ts);
	}

	/**
	 * Pad string to fixed size.
	 */
	private _pad(str: string, size: number): string {
		return str.padEnd(size, " ");
	}

	/**
	 * Format base event prefix.
	 *
	 * Format:
	 * [time] LEVEL PHASE (optional name)
	 */
	private _formatBase(event: RuntimeCoreEvent<string>, withName?: boolean): string {
		const time = this._settings.showTS ? `[${this._formatTimestamp(event.ts)}] ` : "";
		const origin = this._formatOrigin(event.origin);
		const scope = this._formatScope(event.scope);
		const level = this._settings.showEventLevel ? `${this._pad(CoreLevel[event.level].toUpperCase(), 7)} ` : "";
		const phase = this._settings.showEventPhase ? `${this._pad(CoreEventPhase[event.phase].toUpperCase(), 10)} ` : "";


		if (withName && withName === true) return `${time}${scope}${origin}${level}${phase}${event.name}`;
		return `${time}${scope}${origin}${level}${phase}`
	}
	private _formatOrigin(origin: CoreEventOrigin): string {
		if (!this._settings.showEventOrigin) {
			return "";
		}

		return `${this._pad(
			CoreEventOrigin[origin].toUpperCase(),
			5,
		)} `;
	}

	private _formatScope(scope: CoreEventScope): string {
		if (!this._settings.showEventScope) {
			return "";
		}

		return `${this._pad(
			CoreEventScope[scope].toUpperCase(),
			5,
		)} `;
	}
	/**
	 * Format signal event.
	 *
	 * Includes:
	 * - event name
	 * - optional label
	 * - optional details array
	 */
	private _formatSignal(event: RuntimeCoreEvent<string>) {
		let base = this._formatBase(event, true)

		if (event.label) {
			base += ` (${event.label})`
		}

		if (event.details?.length) {
			base += ` [${event.details.join(" ")}]`
		}

		return base
	}

	/**
	 * Format message event.
	 *
	 * Supports:
	 * - simple content messages
	 * - structured messages (title + description)
	 */
	private _formatMessage(
		event: RuntimeCoreEvent<string>,
		msg: string
	): string {
		const base = this._formatBase(event, false);
		return `${base}${msg}`;
	}


	/**
	 * Dispatch signal printing based on level.
	 */
	private _printSignal(event: RuntimeCoreEvent<string>): string | undefined {
		if (event.kind !== CoreEventKind.signal) return;
		return this._colorize(this._formatSignal(event), event.level);

	}

	/**
	 * Dispatch message printing based on level.
	 */
	private _printMessage(
		event: RuntimeCoreEvent<string>
	): string | undefined {
		if (event.kind !== CoreEventKind.message) return;
		const msg = event.message;
		return this._colorize(this._formatMessage(event, msg), event.level);
	}


	/**
	 * Main event handler.
	 * Behavior:
	 * - Filters events by level
	 * - Dispatches to signal or message handlers
	 *
	 * @param event - Runtime event
	 */
	public printEvent = (
		event: RuntimeCoreEvent<string>
	): string | undefined => {

		if (event.kind === CoreEventKind.signal) {
			return this._printSignal(event);
		}

		if (event.kind === CoreEventKind.message) {
			return this._printMessage(event);
		}
	}
	/**
	 * Format an event or a standard console output.
	 *
	 * Filtering and channel routing are handled by ChannelsManager.
	 * This method only returns the rendered content.
	 *
	 * Console values are rendered with `util.format(value)`:
	 * strings are kept verbatim, any other value (including
	 * `undefined`) is rendered as its textual representation.
	 * With `showTS`, console outputs get the same
	 * `[HH:mm:ss.sss] ` prefix as events, unless the call
	 * passed `prefix: false`.
	 */
	public print = (
		content: OutputContent
	): string | undefined => {

		if ("kind" in content) {
			return this.printEvent(content);
		}
		const time = this._settings.showTS && content.prefix ? `[${this._formatTimestamp(content.ts)}] ` : "";
		return this._colorize(`${time}${format(content.content)}`, content.level);
	}
}
