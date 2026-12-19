import {
	CoreEventsShape,
	EffectiveGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	CoreTextsShape,
	BuiltinActionFlags,
	RuntimeAppShape,
	CoreChannelsShape
} from "@types";

import { ActionHook } from "@contexts";

export const versionAction = <
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends EffectiveGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
>(): ActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp, BuiltinActionFlags<'version', "__defaultAction__">> => {

	return async ({ snapshot, tools }) => {
		const { cli, core } = snapshot.meta;
		const lines: string[] = [];

		if (cli.name) {
			lines.push(cli.name);
		}

		if (cli.version) {
			lines.push(tools.i18n.text("versionCliLine", {
				values: { version: cli.version }
			}));
		}

		lines.push(tools.i18n.text("versionPoweredBy", {
			values: { coreVersion: core.version }
		}));

		// Structured output: default channel through Core consoles, without line prefix.
		await tools.console.info(lines.join("\n"), { channel: "default", prefix: false });
	};
};
