import { CoreTranslationsShape } from "@types";

/**
 * Builtin English message dictionary.
 *
 * Current role:
 * - base builtin i18n reference used by the core
 *
 * Forward-compat note:
 * - message `name` values are expected to become event `name` references
 * - they must stay aligned with builtin events declared as `kind: message`
 */
export const BUILTIN_EN_EVENT_TRANSLATIONS = {
	parserInit: 'Parser Init',
	parserInvalidPhase: 'Parser Invalid Phase ! needed: {neededPhase}, received: {currentPhase}, from: {method}',
	parserUnknownGlobalFlag: 'Unknown Global Flag: {flag}',
	parserUnknownModuleFlag: 'Unknown Module Flag: {flag}',
	parserUnknownActionFlag: 'Unknown Action Flag: {flag}',
	parserDuplicateFlag: 'Duplicate flag {flag} for option {opt} in {scope} scope',
	parserMissingFlagValue: 'Flag "{flag}" requires a value ({flag}=<value>)',
	parserUnexpectedFlagValue: 'Flag "{flag}" does not accept a value',
	parserInvalidShortGroup: 'Flag "{flag}" requires a value and cannot appear before the end of a short group',
	parserMissingModule: 'Module is missing',
	parserMissingAction: 'Action for module {module} is missing',
	parserUnknownModule: 'Unknown Module: {module}',
	parserUnknownAction: 'Unknown Action: {action} in module {module}',
	parserReady: 'Parser Ready !',
	stageReady: 'Stage {stage} Ready!',
	globalsInit: "Global Flags Manager Init",
	globalsHooking: "Global Flags Hooking",
	globalsReady: "Global Flags Manager Ready",
	modulesInit: "Module Parsing Init",
	modulesHooking: "Module Flags Hooking",
	modulesReady: "Module Parsing Ready",
	runtimeReady: "Runtime fully resolved, enjoy !",
	parserUsageSingle: "Full Help: {helpCli}",
	parserUsageModule: "Help: {helpCli} -M",
	parserUsageAction: "Help: {helpCli} -G",
	parserUsageModuleFlag: "Help: {helpCli} {module} {action} {flag}",
	modulesMissingActionHook: "hook for module/action {module}/{action} doesn't exit",
	runtimeErrorModuleHelp: "Full Help: {helpCli} help/--help"
} as const satisfies CoreTranslationsShape
