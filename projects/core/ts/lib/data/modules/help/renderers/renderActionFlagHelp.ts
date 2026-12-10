import { Snapshot } from "@data/modules/help";
import { renderFlag, renderSections } from "@data/modules/help/shared";
import { helpActionPath, moduleCommand, type HelpDescription } from "../shared/helpDescriptions";

export function renderActionFlagHelp(snapshot: Snapshot, moduleName: string, actionName: string, flagName: string, describe: HelpDescription): string {

	const actionLabel = actionName === "__defaultAction__" ? "Default" : actionName;
	const action = snapshot.modules.actionIndex.byModule[moduleName]!.byName[actionName]!;

	const flag = action.options![flagName]!;

	let flagHead = `Action Flag Help: ${flagName}`
	flagHead += `\nAction: ${actionLabel} (Module:${moduleCommand(moduleName)})`
	const actionPath = helpActionPath(moduleName, actionName, snapshot.modules.moduleIndex.byName[moduleName]!);
	const description = describe(`${actionPath}.options.${flagName}`, flag);
	if (description) flagHead += `\nDescription: ${description}`;

	const flagOutput = renderFlag(flag);
	return renderSections([flagHead, flagOutput]);
}
