import { describe, it, expect } from "vitest";

import type { RuntimeTestSuite } from "./types";
import {
	CoreChannelsShape,
	CoreEventsShape,
	CustomGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	RuntimeAppShape
} from "@types";

import {
	captureOutput,
	loadCLI,
	ProcessExitError,
	withArgsAndEnv,
	withTempEnvFile
} from "./helpers";


export function createRuntimeTests<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CustomGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape,
	TSetup = unknown
>(
	suite: RuntimeTestSuite<
		TEvents,
		TChannels,
		TStages,
		TGlobals,
		TModules,
		TTexts,
		TApp,
		TSetup
	>
) {
	describe(suite.describe, () => {

		for (const test of suite.tests) {

			it(test.name, async () => {

				const capture = captureOutput();
				let setup: TSetup | undefined;

				const execute = async () => {
					await withArgsAndEnv(test.args, test.envs, async () => {
						const { CLI } = await loadCLI();
						const cli = CLI.init(suite.cli ?? {});
						setup = await suite.setup?.(cli);
						await cli.run();
					});
				};

				try {
					const run = test.envFile
						? withTempEnvFile(test.envFile.content, test.envFile.path, execute)
						: execute();

					if (test.expectedExitCode === undefined) {
						await run;
					} else {
						await expect(run).rejects.toBeInstanceOf(ProcessExitError);
						await expect(run).rejects.toMatchObject({ code: test.expectedExitCode });
					}

					const output = capture.getOutput();
					for (const expected of test.expectOutput ?? []) {
						expect(output).toContain(expected);
					}
					await test.assert?.({ output, calls: capture.calls, setup });
				} finally {
					capture.restore();
				}
			});
		}
	});
}
