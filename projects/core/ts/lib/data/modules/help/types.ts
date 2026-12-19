import { SnapshotFullContext } from "@contexts";
import {
	CoreChannelsShape,
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
} from "@types";

export type HelpRoute =
	| { route: "normalHelp" }
	| { route: "fullHelp", stage: string }
	| { route: "allGlobalsHelp" }
	| { route: "allModulesHelp" }
	| { route: "allStageEnvsHelp", stage: string }
	| { route: "stageEnvHelp", stage: string, env: string }
	| { route: "globalFlagHelp", group: string, flag: string }
	| { route: "moduleHelp", module: string }
	| { route: "moduleFlagHelp", module: string, flag: string }
	| { route: "actionHelp", module: string, action: string }
	| { route: "actionFlagHelp", module: string, action: string, flag: string }
	| { route: "stageEnvNotFound", stage: string, env: string }
	| { route: "globalFlagNotFound", flag: string }
	| { route: "moduleNotFound", module: string }
	| { route: "moduleFlagNotFound", module: string, flag: string }
	| { route: "actionNotSupported", module: string }
	| { route: "actionNotFound", module: string, action: string }
	| { route: "actionFlagNotFound", module: string, action: string, flag: string }
	| { route: "notAflagError", module: string, action: string, flag: string }
	| { route: "helpFlagConflictError" };

/**
 * Help routes reporting an invalid help request.
 */
export type HelpErrorRoute = Extract<HelpRoute, {
	route:
	| "stageEnvNotFound"
	| "globalFlagNotFound"
	| "moduleNotFound"
	| "moduleFlagNotFound"
	| "actionNotSupported"
	| "actionNotFound"
	| "actionFlagNotFound"
	| "notAflagError"
	| "helpFlagConflictError";
}>;

export type Snapshot = SnapshotFullContext<
	CoreEventsShape,
	CoreChannelsShape,
	CoreStagesShape,
	EffectiveGlobalsShape,
	CoreModulesShape
>;
