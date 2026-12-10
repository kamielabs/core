import { Snapshot } from "@data/modules/help";
import { renderSections } from "@data/modules/help/shared";
import type { HelpDescription } from "../shared/helpDescriptions";

export function renderAllModulesHelp(snapshot: Snapshot, helpCli: string, describe: HelpDescription): string {

	const modules = snapshot.modules.modules;

	const sections: string[] = [];
	const header = `All Modules Help`
	const details = `Details:\n  ${helpCli} <module>`;
	sections.push(header, details);

	let modulesOutput = "Modules:";
	for (const [moduleName, module] of Object.entries(modules)) {
		modulesOutput += `\n  ${moduleName}`
		const description = describe(`modules.${moduleName}`, module);
		if (description) modulesOutput += ` -> ${description}`;
	}
	sections.push(modulesOutput);

	return renderSections(sections);
}
