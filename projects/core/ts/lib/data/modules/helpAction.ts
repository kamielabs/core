import {
	CoreEventsShape,
	CoreGlobalsShape,
	CoreModulesShape,
	CoreStagesShape,
	BuiltinActionFlags,
	RuntimeAppShape,
	CoreChannelsShape,
	CoreTextsShape
} from "@types";

import { ActionHook } from "@contexts";
import { HelpRoute } from "@data/modules/help";
import type { HelpDescription } from "./help/shared/helpDescriptions";
import {
	renderActionFlagHelp,
	renderActionHelp,
	renderAllGlobalsHelp,
	renderAllModulesHelp,
	renderAllStagesHelp,
	renderFullHelp,
	renderGlobalFlagHelp,
	renderHelpError,
	renderModuleFlagHelp,
	renderModuleHelp,
	renderNormalHelp,
	renderStageEnvHelp
} from "@data/modules/help/renderers";

export const helpAction = <
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
>(): ActionHook<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp, BuiltinActionFlags<'help', "__defaultAction__">> => {

	return async ({ options, args, snapshot, runtime, tools }) => {
		const ignored = [...args];
		const [arg1] = args;

		const consumeArg = () => {
			ignored.shift();
		}

		const resolveCanonical = (
			input: string,
			aliases?: Record<string, string>
		) => aliases?.[input] ?? input;

		const resolveFlag = <
			T extends { optionName: string },
		>(
			flag: string,
			index?: { byKey: Record<string, T> }
		) => {

			const resolved = index?.byKey[flag];

			if (!resolved) {
				return {
					found: false,
					name: flag
				} as const;
			}

			return {
				found: true,
				name: resolved.optionName
			} as const;
		};

		const resolveGlobalFlag = (
			flag: string,
			index?: {
				byKey: Record<
					string,
					{
						groupName: string;
						optionName: string;
					}
				>
			}
		) => {

			const resolved = index?.byKey[flag];

			if (!resolved) {
				return {
					found: false,
					name: flag
				} as const;
			}

			return {
				found: true,
				group: resolved.groupName,
				name: resolved.optionName
			} as const;
		};

		const helpRoute = (): HelpRoute => {

			if (Object.entries(options).length > 1) {
				return { route: "helpFlagConflictError" }
			}

			const currentStage = runtime.stage!.name;

			if (options["full"]) return { route: "fullHelp", stage: currentStage };
			if (options["globals-all"]) return { route: "allGlobalsHelp" };
			if (options["modules-all"]) return { route: "allModulesHelp" };

			if (options["stage-envs-all"]) return { route: "allStageEnvsHelp", stage: currentStage };

			if (options["stage-env"]) {
				const env = options["stage-env"].toString();
				if (snapshot.stages.envIndex.byStage[currentStage]!.byEnv[env]) return { route: 'stageEnvHelp', stage: currentStage, env }
				return { route: "stageEnvNotFound", stage: currentStage, env }
			}

			if (options["global"]) {
				const globalOption = options["global"].toString();
				if (globalOption.startsWith('-')) {


					const globalFlag = resolveGlobalFlag(globalOption, snapshot.globals.flagIndex);

					if (globalFlag.found) return { route: "globalFlagHelp", group: globalFlag.group, flag: globalFlag.name };
					return { route: "globalFlagNotFound", flag: globalFlag.name };
				}
				const globalEnv = snapshot.globals.envIndex.byEnv[globalOption];
				if (globalEnv) {
					return { route: "globalFlagHelp", group: globalEnv.groupName, flag: globalEnv.optionName }
				}
				return { route: "globalFlagNotFound", flag: globalOption };
			}

			if (!arg1) { return { route: "normalHelp" }; }
			// on consomme arg1 vu qu'il existe quoiqu'il arrive
			consumeArg();

			if (arg1.startsWith("-")) {
				const globalFlag = resolveGlobalFlag(arg1, snapshot.globals.flagIndex);

				if (globalFlag.found) return { route: "globalFlagHelp", group: globalFlag.group, flag: globalFlag.name };

				return { route: "globalFlagNotFound", flag: globalFlag.name };
			}

			// Module path: one keyword per level, like the command line
			// (`help workspaces exclusions add`). A keyword is looked up
			// among the sub-modules of the previous one; dotted keywords
			// are never modules.
			const moduleIndex = snapshot.modules.moduleIndex;
			const findModule = (parentPath: string, keyword: string) => {
				if (keyword.includes(".")) return undefined;
				const candidate = parentPath === "" ? keyword : `${parentPath}.${keyword}`;
				const canonical = resolveCanonical(candidate, moduleIndex.byAlias);
				const found = moduleIndex.byName[canonical];
				return found ? { key: canonical, module: found } : undefined;
			};

			const typed = [arg1];
			let selected = findModule("", arg1);
			if (!selected) return { route: "moduleNotFound", module: arg1 };

			let next = args[1];
			while (selected.module.modules) {
				if (!next) return { route: "moduleHelp", module: selected.key };
				consumeArg();
				if (next.startsWith("-")) return { route: "moduleFlagNotFound", module: selected.key, flag: next };
				typed.push(next);
				const subModule = findModule(selected.key, next);
				if (!subModule) return { route: "moduleNotFound", module: typed.join(" ") };
				selected = subModule;
				next = args[typed.length];
			}

			const moduleKey = selected.key;
			const module = selected.module;
			const arg2 = args[typed.length];
			const arg3 = args[typed.length + 1];

			if (!arg2) {
				return (module.defaultAction)
					? { route: "actionHelp", module: moduleKey, action: "__defaultAction__" }
					: { route: "moduleHelp", module: moduleKey };
			}

			// Arg2 existe alors on le consomme aussi
			consumeArg();

			if (arg2.startsWith("-")) {
				if (module.defaultAction) {
					if (!module.defaultAction.__defaultAction__.options) return { route: "actionFlagNotFound", module: moduleKey, action: "__defaultAction__", flag: arg2 };
					const actionFlag = resolveFlag(arg2, snapshot.modules.flagIndex.action[moduleKey]!["__defaultAction__"]);

					if (actionFlag.found) return { route: "actionFlagHelp", module: moduleKey, action: "__defaultAction__", flag: actionFlag.name };
					return { route: "actionFlagNotFound", module: moduleKey, action: "__defaultAction__", flag: arg2 };
				}

				if (!module.options) return { route: "moduleFlagNotFound", module: moduleKey, flag: arg2 };

				const moduleFlag = resolveFlag(arg2, snapshot.modules.flagIndex.module[moduleKey]);

				if (moduleFlag.found) return { route: "moduleFlagHelp", module: moduleKey, flag: moduleFlag.name };
				return { route: "moduleFlagNotFound", module: moduleKey, flag: moduleFlag.name };
			}

			if (module.defaultAction) return { route: "actionNotSupported", module: moduleKey }

			const actionKey = resolveCanonical(arg2, snapshot.modules.actionIndex.byModule[moduleKey]?.byAlias);
			const action = snapshot.modules.actionIndex.byModule[moduleKey]!.byName[actionKey];

			if (!action) return { route: "actionNotFound", module: moduleKey, action: arg2 };

			if (!arg3) return { route: "actionHelp", module: moduleKey, action: actionKey };
			// Arg3 existe alors on le consomme aussi
			consumeArg();

			if (arg3.startsWith("-")) {
				if (!action.options) return { route: "actionFlagNotFound", module: moduleKey, action: actionKey, flag: arg3 };

				const actionFlag = resolveFlag(arg3, snapshot.modules.flagIndex.action[moduleKey]![actionKey]);
				if (actionFlag.found) return { route: "actionFlagHelp", module: moduleKey, action: actionKey, flag: actionFlag.name };
				return { route: "actionFlagNotFound", module: moduleKey, action: actionKey, flag: arg3 };
			}
			return { route: "notAflagError", module: moduleKey, action: actionKey, flag: arg3 };

		}

		const help = helpRoute();


		const mode = "__defaultModule__" in snapshot.modules.modules ? 'single' : 'modular';
		const bootstrap = runtime.bootstrap!;
		const bin = bootstrap.script.ext === "js" ? "node" : "tsx"
		const script = bin + " " + bootstrap.script.file;

		const helpCli = mode === 'single'
			? `${script} --help`
			: `${script} help`;

		const describe: HelpDescription = (path, declaration) => {
			if (typeof declaration.description !== "string") return undefined;

			// These paths come from canonical snapshot keys, not from argv.
			const key = `${path}.description` as Parameters<typeof tools.i18n.description>[0];
			return tools.i18n.description(key);
		};

		// Help screens are structured outputs: routed to the default
		// channel through Core consoles, without line prefix.
		const print = (text: string): Promise<void> =>
			tools.console.info(text, { channel: "default", prefix: false });

		const printError = async (text: string): Promise<void> => {
			await tools.console.error(text, { channel: "default", prefix: false });
			process.exit(1);
		};

		switch (help.route) {
			case "normalHelp": return print(renderNormalHelp(snapshot, helpCli));
			case "fullHelp": return print(renderFullHelp(snapshot, help.stage, describe));
			case "allStageEnvsHelp": return print(renderAllStagesHelp(snapshot, helpCli, help.stage, describe));
			case "allGlobalsHelp": return print(renderAllGlobalsHelp(snapshot, helpCli, describe));
			case "allModulesHelp": return print(renderAllModulesHelp(snapshot, helpCli, describe));
			case "globalFlagHelp": return print(renderGlobalFlagHelp(snapshot, help.group, help.flag, describe));
			case "stageEnvHelp": return print(renderStageEnvHelp(snapshot, help.stage, help.env, describe));
			case "moduleHelp": return print(renderModuleHelp(snapshot, helpCli, help.module, describe));
			case "moduleFlagHelp": return print(renderModuleFlagHelp(snapshot, help.module, help.flag, describe));
			case "actionHelp": return print(renderActionHelp(snapshot, helpCli, help.module, help.action, describe));
			case "actionFlagHelp": return print(renderActionFlagHelp(snapshot, help.module, help.action, help.flag, describe));

			case "stageEnvNotFound": return printError(renderHelpError(helpCli, help));
			case "globalFlagNotFound": return printError(renderHelpError(helpCli, help));
			case "moduleNotFound": return printError(renderHelpError(helpCli, help));
			case "moduleFlagNotFound": return printError(renderHelpError(helpCli, help));
			case "actionNotSupported": return printError(renderHelpError(helpCli, help));
			case "actionNotFound": return printError(renderHelpError(helpCli, help));
			case "actionFlagNotFound": return printError(renderHelpError(helpCli, help));
			case "helpFlagConflictError": return printError(renderHelpError(helpCli, help));
			case "notAflagError": return printError(renderHelpError(helpCli, help));
		}
	}
};
