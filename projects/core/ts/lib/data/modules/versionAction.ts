import {
	CoreEventsShape,
	CoreGlobalsShape,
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
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
>(): ActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp, BuiltinActionFlags<TModules, 'version', "__defaultAction__">> => {

	return ({ snapshot, tools }) => {
		const { cli, core } = snapshot.meta;

		if (cli.name) {
			console.log(cli.name);
		}

		if (cli.version) {
			console.log(tools.i18n.text("versionCliLine", {
				values: { version: cli.version }
			}));
		}

		console.log(tools.i18n.text("versionPoweredBy", {
			values: { coreVersion: core.version }
		}));
	};
};
