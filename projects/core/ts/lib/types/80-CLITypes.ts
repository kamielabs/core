import { CoreEngineName, FinalChannels, FinalGlobals, FinalModules, FinalStages, FinalTexts } from "@data";
import {
	CoreEventsShape,
	CoreStagesShape,
	CoreGlobalsShape,
	ParsedOptionValue,
	RuntimeGlobalsDraft,
	RuntimeGlobalsFacts,
	CoreModulesShape,
	CoreLevelLabel,
	CoreMetaShape,
	CoreEventsShapeDecl,
	RuntimeAppShape,
	CoreEventScopeLabel,
	CoreChannelsShape,
	CoreTextsShape
} from "@types";

/**
 * Internal mutable CLI parsing context.
 *
 * Populated progressively by the parser.
 */
export interface RuntimeCliContext {
	globals?: RuntimeGlobalsDraft;
	module?: string;
	moduleOptions?: Record<string, ParsedOptionValue>;
	action?: string | undefined;
	actionOptions?: Record<string, ParsedOptionValue>;
	args?: string[];
}

/**
 * Internal CLI parsing result.
 */
export interface ParsedCliContextResult {
	context: RuntimeCliContext;
	ignored: string[];
}

/**
 * Immutable view of parsed CLI data temporarily exposed
 * through the finalized Core runtime.
 *
 * This contract does not alter the internal parser lifecycle.
 */
export interface RuntimeParserFacts {
	readonly context: {
		readonly globals?: RuntimeGlobalsFacts;
		readonly module?: string;
		readonly moduleOptions?: Readonly<Record<string, ParsedOptionValue>>;
		readonly action?: string | undefined;
		readonly actionOptions?: Readonly<Record<string, ParsedOptionValue>>;
		readonly args?: readonly string[];
	};

	readonly ignored: readonly string[];
}

export type CoreConsoleSettings = {
	level?: keyof typeof CoreLevelLabel;
	scope?: keyof typeof CoreEventScopeLabel;
	colors?: boolean;
	showEventScope?: boolean;
	showEventOrigin?: boolean;
	showEventTS?: boolean;
	showEventLevel?: boolean;
	showEventPhase?: boolean;
}

export type CLISettings = {
	console?: CoreConsoleSettings;
	defaultStageName?: string;
	engine?: CoreEngineName;
	skipI18nWarnings?: boolean;
}

export type CLIUserSettings<
	TCustomEvents extends CoreEventsShape,
	TCustomChannels extends CoreChannelsShape,
	TCustomStages extends CoreStagesShape,
	TCustomGlobals extends CoreGlobalsShape,
	TCustomModules extends CoreModulesShape,
	TCustomTexts extends CoreTextsShape,
	TCustomApp extends RuntimeAppShape
> = {
	meta?: Partial<CoreMetaShape["cli"]> | undefined;
	settings?: CLISettings | undefined;
	events: CoreEventsShapeDecl<TCustomEvents>;
	channels: FinalChannels<TCustomChannels>;
	stages: FinalStages<TCustomStages>;
	texts: FinalTexts<TCustomTexts>;
	globals: FinalGlobals<TCustomGlobals>;
	modules: FinalModules<TCustomModules>;
	app?: TCustomApp;
}

export type CLIOptions<
	TCustomEvents extends CoreEventsShape = {},
	TCustomChannels extends CoreChannelsShape = {},
	TCustomStages extends CoreStagesShape = {},
	TCustomGlobals extends CoreGlobalsShape = {},
	TCustomModules extends CoreModulesShape = {},
	TCustomTexts extends CoreTextsShape = {},
	TCustomApp extends RuntimeAppShape = {}
> = {
	meta?: Partial<CoreMetaShape["cli"]> | undefined;
	settings?: CLISettings;
	events?: TCustomEvents;
	channels?: TCustomChannels;
	stages?: TCustomStages;
	texts?: TCustomTexts;
	globals?: TCustomGlobals;
	modules?: TCustomModules;
	app?: TCustomApp
}

