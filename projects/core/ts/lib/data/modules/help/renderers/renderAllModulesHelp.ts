import { Snapshot } from "@data/modules/help";
import { renderSections } from "@data/modules/help/shared";
import type { DeepReadonly, ModuleInfos } from "@types";
import type { HelpDescription } from "../shared/helpDescriptions";

export function renderAllModulesHelp(snapshot: Snapshot, helpCli: string, describe: HelpDescription): string {

	const modules = snapshot.modules.modules;

	const sections: string[] = [];
	const header = `All Modules Help`
	const details = `Details:\n  ${helpCli} <module>`;
	sections.push(header, details);

	// Sub-modules are listed under their container, one indent per level.
	const renderModules = (
		entries: Array<[string, DeepReadonly<ModuleInfos>]>,
		descriptionPrefix: `modules.${string}`,
		depth: number
	): string => {
		let output = "";
		for (const [moduleName, module] of entries) {
			const descriptionPath: `modules.${string}` = `${descriptionPrefix}${moduleName}`;
			output += `\n${"  ".repeat(depth)}${moduleName}`;
			const description = describe(descriptionPath, module);
			if (description) output += ` -> ${description}`;
			if (module.modules) {
				output += renderModules(Object.entries(module.modules), `${descriptionPath}.modules.`, depth + 1);
			}
		}
		return output;
	};

	const entries: Array<[string, DeepReadonly<ModuleInfos>]> = Object.entries(modules);
	sections.push("Modules:" + renderModules(entries, "modules.", 1));

	return renderSections(sections);
}
