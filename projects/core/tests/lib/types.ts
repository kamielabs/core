import { CLI } from "@kamie-oss/core";
import {
	CLIInitOptions,
	CoreChannelsShape,
	CoreEventsShape,
	CustomGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

import type { ConsoleCall } from "./helpers";

export type RuntimeTest<TSetup = unknown> = {
	name: string;
	args?: string[];
	envs?: Record<string, string>;
	envFile?: { path: string; content: string; };
	expectedExitCode?: number;
	expectOutput?: string[];

	assert?: (ctx: {
		output: string;
		calls: readonly ConsoleCall[];
		setup: TSetup | undefined;
	}) => void | Promise<void>;
};

export type RuntimeTestSuite<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CustomGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TSetup = unknown
> = {
	describe: string;

	cli?: CLIInitOptions<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp
	>;

	setup?: (
		cli: ReturnType<
			typeof CLI.init<
				TEvents,
				TChannels,
				TStages,
				TGlobals,
				TModules,
				TTexts,
				TApp
			>
		>
	) => TSetup;

	tests: RuntimeTest<TSetup>[];
};
