// WARNING:
// - This is the central context of the entire core
// - It provides full access to all managers, services, and runtime components
// - Any change here has system-wide impact

// NOTE:
// - Context is intentionally CYCLIC (all components can access each other)
// - Consumers MUST respect initialization phases before using components

import type {
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreTextsShape,
	RuntimeAppShape,
	CLISettings
} from "@types";

import type {
	ChannelsManager,
	EventsManager,
	MetaManager,
	BootstrapManager,
	StagesManager,
	I18nManager,
	ParserManager,
	GlobalsManager,
	ModulesManager,
	RuntimeManager,
	EnginesManager
} from "@managers";

import type { CoreProviders } from "@providers";

import type {
	CoreAPIsContext,
	CoreServicesContext,
	HelpersContext
} from "@contexts";

/**
 * Central internal context of a Core instance.
 *
 * Provides access to configuration, providers, helpers,
 * managers, services and internal APIs.
 *
 * The context is progressively assembled by CLI during
 * synchronous construction and shared by Core components.
 *
 * Its dependency model is intentionally cyclic.
 *
 * Lifecycle:
 * - Synchronous component construction.
 * - Asynchronous component initialization.
 * - Progressive runtime resolution.
 * - Application action execution.
 *
 * Component availability does not imply initialization
 * or runtime resolution readiness.
 *
 * Consumers must respect the lifecycle and availability
 * requirements of the components they access.
 *
 * This context represents the internal component graph,
 * not the immutable Core runtime facts or the runtime
 * views exposed to developer hooks.
 *
 * @template TEvents - Event declaration shape.
 * @template TChannels - Channel declaration shape.
 * @template TStages - Stage declaration shape.
 * @template TGlobals - Global option declaration shape.
 * @template TModules - Module declaration shape.
 * @template TTexts - Standalone text declaration shape.
 * @template TApp - Application-owned runtime state shape.
 */
export type Context<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> = {

	// -----------------------------------------------------
	// CONFIGURATION AND FOUNDATIONS
	// -----------------------------------------------------

	/** Effective CLI configuration settings. */
	settings: CLISettings;

	/** Low-level system and utility providers. */
	providers: CoreProviders;

	/** Internal Core helper components. */
	helpers: HelpersContext;

	// -----------------------------------------------------
	// OUTPUT AND EVENT INFRASTRUCTURE
	// -----------------------------------------------------

	/**
	 * Owns output listener management, filtering,
	 * routing, replay and native console dispatch.
	 */
	channels: ChannelsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Owns runtime event creation, history, flow
	 * listeners and event dispatch semantics.
	 */
	events: EventsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	// -----------------------------------------------------
	// SERVICES AND APIS
	// -----------------------------------------------------

	/**
	 * Services responsible for constructing runtime views,
	 * declaration snapshots and developer hook tools.
	 */
	services: CoreServicesContext;

	/**
	 * Developer hook registration API and builtin
	 * console presentation service.
	 */
	api: CoreAPIsContext<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	// -----------------------------------------------------
	// RUNTIME ORCHESTRATION
	// -----------------------------------------------------

	/**
	 * Owns runtime state progression and the progressive
	 * assembly of finalized Core runtime facts.
	 *
	 * Also owns the application runtime state reference.
	 */
	runtime: RuntimeManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Selects, instantiates and delegates execution
	 * to the configured Core engine.
	 */
	engine: EnginesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	// -----------------------------------------------------
	// DECLARATION AND RESOLUTION MANAGERS
	// -----------------------------------------------------

	/** Owns Core and application metadata. */
	meta: MetaManager;

	/** Resolves initial process and script runtime facts. */
	bootstrap: BootstrapManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/** Owns stage declarations and active stage resolution. */
	stages: StagesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Resolves internationalization catalogs and provides
	 * event, text and declaration translation capabilities.
	 */
	i18n: I18nManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/** Owns progressive command-line parsing and parser snapshots. */
	parser: ParserManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/** Owns global option declarations and runtime resolution. */
	globals: GlobalsManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Owns module and action declarations, runtime selection,
	 * hook registration and action execution.
	 */
	modules: ModulesManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;
};
