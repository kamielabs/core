export {
	CoreEventKind,
	CoreEventPhase,
	CoreLevel,
	CoreEventScope,
	CoreEventKindLabel,
	CoreEventPhaseLabel,
	CoreLevelLabel,
	CoreEventScopeLabel
} from "@types";
export type {
	GlobalOption,
	Option,
	CoreEvent,
	RuntimeCoreEvent,
	OutputContent,
	OutputListenerHandler,
	OutputListenerLevel,
	ConsoleOutputValue
} from "@types";

// CLI.init() declaration shapes: declare each part apart with
// `const X = { ... } as const satisfies CoreEventsShape`.
export type {
	CLISettings,
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreTextsShape
} from "@types";

