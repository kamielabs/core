import type {
	CoreEngineName,
	FinalChannels,
	FinalGlobals,
	FinalModules,
	FinalStages,
	FinalTexts
} from "@data";

import type {
	CoreEventsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	OutputListenerLevel,
	CoreMetaShape,
	CoreEventsShapeDecl,
	RuntimeAppShape,
	CoreEventScopeLabel,
	CoreChannelsShape,
	CoreTextsShape
} from "@types";

// -----------------------------------------------------
// CORE CONSOLE SETTINGS
// -----------------------------------------------------

/**
 * Configuration of the builtin Core console renderer
 * and its associated system output listener.
 *
 * Level filtering applies to both runtime events and
 * standalone console outputs.
 *
 * Scope filtering and event metadata presentation
 * apply exclusively to runtime events.
 *
 * Omitted properties preserve the corresponding
 * builtin CLI defaults.
 */
export type CoreConsoleSettings = {
	/**
	 * Minimum accepted output severity level, at most `info`.
	 *
	 * Applies to both events and standalone console outputs.
	 * Info and higher outputs are never filtered.
	 *
	 * @default "info"
	 */
	level?: OutputListenerLevel;

	/**
	 * Minimum accepted event scope.
	 *
	 * Does not apply to standalone console outputs.
	 * Warning, error and fatal events bypass scope filtering.
	 *
	 * @default "app"
	 */
	scope?: keyof typeof CoreEventScopeLabel;

	/**
	 * Enable severity-based colorization of events
	 * and standalone console outputs.
	 *
	 * Only affects builtin console rendering.
	 * Does not modify the original output content.
	 *
	 * @default true
	 */
	colors?: boolean;

	/**
	 * Include the event scope in formatted event output.
	 *
	 * @default false
	 */
	showEventScope?: boolean;

	/**
	 * Include the event origin in formatted event output.
	 *
	 * @default false
	 */
	showEventOrigin?: boolean;

	/**
	 * Include the formatted timestamp, for events and
	 * `tools.console.*` outputs.
	 *
	 * @default false
	 */
	showTS?: boolean;

	/**
	 * Include the event severity level.
	 *
	 * @default false
	 */
	showEventLevel?: boolean;

	/**
	 * Include the event lifecycle phase.
	 *
	 * @default false
	 */
	showEventPhase?: boolean;
};

// -----------------------------------------------------
// CLI SETTINGS
// -----------------------------------------------------

/**
 * Core execution and presentation settings.
 *
 * Allows developers to selectively override builtin
 * CLI configuration defaults.
 *
 * These settings configure Core behavior independently
 * of application declaration dictionaries.
 */
export type CLISettings = {
	/**
	 * Builtin console configuration overrides.
	 */
	console?: CoreConsoleSettings;

	/**
	 * Alternative selection name for the builtin
	 * "default" stage.
	 *
	 * When the stage environment variable matches this
	 * name, the canonical "default" stage is selected.
	 *
	 * This setting does not replace the builtin default
	 * stage with another declared stage.
	 *
	 * @default "default"
	 */
	defaultStageName?: string;

	/**
	 * Core execution engine selection.
	 *
	 * Must reference an available builtin engine.
	 */
	engine?: CoreEngineName;

	/**
	 * Reserved for future internationalization warning controls.
	 *
	 * Currently has no effect on catalog validation,
	 * language resolution or warning emission.
	 *
	 * @default false
	 */
	skipI18nWarnings?: boolean;
};

// -----------------------------------------------------
// CLI INITIALIZATION OPTIONS
// -----------------------------------------------------

/**
 * Developer-provided initialization options for CLI.init().
 *
 * Contains original application declarations before
 * builtin integration and declarative transformations.
 *
 * Each declaration domain is optional and independently
 * processed by its corresponding builder.
 *
 * Generic declaration types preserve the information
 * required for typed runtime hooks, tools and snapshots.
 */
export type CLIInitOptions<
	TCustomEvents extends CoreEventsShape = {},
	TCustomChannels extends CoreChannelsShape = {},
	TCustomStages extends CoreStagesShape = {},
	TCustomGlobals extends CoreGlobalsShape = {},
	TCustomModules extends CoreModulesShape = {},
	TCustomTexts extends CoreTextsShape = {},
	TCustomApp extends RuntimeAppShape = {}
> = {
	/** Application metadata overrides. */
	meta?: Partial<CoreMetaShape["cli"]> | undefined;

	/** Core configuration overrides. */
	settings?: CLISettings;

	/** Custom event declarations. */
	events?: TCustomEvents;

	/** Custom channel declarations. */
	channels?: TCustomChannels;

	/** Custom stage declarations and extensions. */
	stages?: TCustomStages;

	/** Custom global option declarations. */
	globals?: TCustomGlobals;

	/** Custom module and action declarations. */
	modules?: TCustomModules;

	/** Custom standalone text declarations. */
	texts?: TCustomTexts;

	/** Initial mutable application-owned runtime state. */
	app?: TCustomApp;
};

// -----------------------------------------------------
// ASSEMBLED CLI OPTIONS
// -----------------------------------------------------

/**
 * Assembled options consumed by the private CLI constructor.
 *
 * Produced by CLI.init() after independent processing
 * of the original declaration sources by their builders.
 *
 * Contains the complete builtin and custom declaration
 * dictionaries required to construct Core managers,
 * services and the internal execution context.
 *
 * These declarations are assembled but have not yet
 * completed manager initialization or runtime resolution.
 */
export type CLIOptions<
	TCustomEvents extends CoreEventsShape,
	TCustomChannels extends CoreChannelsShape,
	TCustomStages extends CoreStagesShape,
	TCustomGlobals extends EffectiveGlobalsShape,
	TCustomModules extends CoreModulesShape,
	TCustomTexts extends CoreTextsShape,
	TCustomApp extends RuntimeAppShape
> = {
	/** Application metadata overrides. */
	meta?: Partial<CoreMetaShape["cli"]> | undefined;

	/** Core configuration overrides. */
	settings?: CLISettings | undefined;

	/** Assembled event declarations. */
	events: CoreEventsShapeDecl<TCustomEvents>;

	/** Assembled channel declarations. */
	channels: FinalChannels<TCustomChannels>;

	/** Assembled stage declarations. */
	stages: FinalStages<TCustomStages>;

	/** Assembled standalone text declarations. */
	texts: FinalTexts<TCustomTexts>;

	/** Assembled global option declarations. */
	globals: FinalGlobals<TCustomGlobals>;

	/** Assembled module and action declarations. */
	modules: FinalModules<TCustomModules>;

	/** Initial mutable application-owned runtime state. */
	app?: TCustomApp;
};
