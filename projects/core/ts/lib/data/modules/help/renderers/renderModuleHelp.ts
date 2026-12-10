import { Snapshot } from "@data/modules/help";
import { renderSections } from "@data/modules/help/shared";
import { moduleCommand, moduleDescriptionPath, type HelpDescription } from "../shared/helpDescriptions";

export function renderModuleHelp(snapshot: Snapshot, helpCli: string, moduleName: string, describe: HelpDescription): string {
	const module = snapshot.modules.moduleIndex.byName[moduleName]!;
	const command = moduleCommand(moduleName);
	let header = `Module Help: ${command}`;
	if (module.aliases) header += `\nAliases: ${module.aliases.join(', ')}`;
	const modulePath = moduleDescriptionPath(moduleName);
	const description = describe(modulePath, module);
	if (description) header += `\nDescription: ${description}`;

	const sections: string[] = [];

	// Container: it only routes to sub-modules (no flags, no actions).
	if (module.modules) {
		const details = `Details:\n  Sub-module: ${helpCli} ${command} <sub-module>`;
		let subModulesOutput = `Sub-modules:`;
		for (const [subModuleName, subModule] of Object.entries(module.modules)) {
			subModulesOutput += `\n  ${subModuleName}`;
			if (subModule.aliases) subModulesOutput += ` (${subModule.aliases.join(', ')})`;
			if (subModule.modules) subModulesOutput += ` [container]`;
			const subModuleDescription = describe(`${modulePath}.modules.${subModuleName}`, subModule);
			if (subModuleDescription) subModulesOutput += `: ${subModuleDescription}`;
		}
		sections.push(header, details, subModulesOutput);
		return renderSections(sections);
	}

	let details = `Details:\n  Action: ${helpCli} ${command} <action>`
	details += module.options ? `\n  Flag: ${helpCli} ${command} <-f/--flag/--alias>` : "";

	sections.push(header, details);

	let moduleOptionsOutput: string | undefined = undefined
	let moduleActionsOutput: string | undefined;
	if (module.options) {
		moduleOptionsOutput = `Flags:`;
		for (const [flagName, flag] of Object.entries(module.options)) {

			const flagValueHint = flag.valueHint ? `=${flag.valueHint}` : undefined;

			moduleOptionsOutput += `\n  ${flagName}:\n`;
			moduleOptionsOutput += `    --${flag.long}`;
			if (flagValueHint) moduleOptionsOutput += flagValueHint;


			if (flag.short) {
				moduleOptionsOutput += `/-${flag.short}`;
				if (flagValueHint) moduleOptionsOutput += flagValueHint;

			}


			if (flag.aliases) {
				moduleOptionsOutput += " ("
				for (const alias of flag.aliases) {
					if (flag.aliases.indexOf(alias) !== 0) moduleOptionsOutput += "/"
					if (alias.length === 1) {
						moduleOptionsOutput += `-${alias}`;
					} else {
						moduleOptionsOutput += `--${alias}`
					}
					if (flagValueHint) moduleOptionsOutput += flagValueHint;
				}
				moduleOptionsOutput += ")"
			}

		}

	}

	if (module.actions) {
		moduleActionsOutput = `Actions:`;
		for (const [actionName, action] of Object.entries(module.actions)) {
			moduleActionsOutput += `\n  ${actionName}`;
			if (action.aliases) moduleActionsOutput += ` (${action.aliases.join(', ')})`;
			const actionDescription = describe(`${modulePath}.actions.${actionName}`, action);
			if (actionDescription) moduleActionsOutput += `: ${actionDescription}`;
		}
	}


	if (moduleOptionsOutput) sections.push(moduleOptionsOutput);
	if (moduleActionsOutput) sections.push(moduleActionsOutput);

	const output = renderSections(sections);

	return output;

}
