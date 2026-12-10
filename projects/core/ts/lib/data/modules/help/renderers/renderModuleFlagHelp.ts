import { Snapshot } from "@data/modules/help";
import { renderFlag, renderSections } from "@data/modules/help/shared";
import { moduleCommand, moduleDescriptionPath, type HelpDescription } from "../shared/helpDescriptions";

export function renderModuleFlagHelp(snapshot: Snapshot, moduleName: string, flagName: string, describe: HelpDescription): string {

	const module = snapshot.modules.moduleIndex.byName[moduleName]!

	const flag = module.options![flagName]!;

	let flagHead = `Module Flag Help: ${flagName}`
	flagHead += `\nModule: ${moduleCommand(moduleName)}`
	const description = describe(`${moduleDescriptionPath(moduleName)}.options.${flagName}`, flag);
	if (description) flagHead += `\nDescription: ${description}`;
	const flagOutput = renderFlag(flag);
	return renderSections([flagHead, flagOutput]);
}
