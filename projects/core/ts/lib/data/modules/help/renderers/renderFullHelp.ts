import { Snapshot } from "@data/modules/help";
import {
	renderFlagInline,
	renderFullAction,
	renderSections,
	HelpDescription
} from "@data/modules/help/shared";
import type {
	ModuleInfos,
	DeepReadonly
} from "@types";

export function renderFullHelp(snapshot: Snapshot, stageName: string, describe: HelpDescription): string {


	const sections: string[] = [];

	const header = "Full Help";
	sections.push(header);


	const stage = snapshot.stages.stages[stageName]!

	const file = stage.file!;
	const stageOptions = stage.options!;

	const stageHeader = `Stage:\n  Name: ${stageName}\n  File: ${file}`

	let stageOutput = stageHeader + "\n  Options:\n"
	let firstOpt = true;
	for (const [optionName, option] of Object.entries(stageOptions)) {
		if (!firstOpt) stageOutput += "\n";
		firstOpt = false;
		stageOutput += `    ${optionName}`;
		const description = describe(`stages.${stageName}.options.${optionName}`, option);
		stageOutput += description ? `: ${description} ->` : " ->";
		stageOutput += `\n      Env: ${option.env}`;
		stageOutput += `\n      Default value: '${option.default}'`
	}
	stageOutput.trim()
	sections.push(stageOutput);


	const globals = snapshot.globals.options;
	const globalsHeader = `Global Options:`;

	let globalsOutput = globalsHeader;
	for (const [groupName, group] of Object.entries(globals)) {

		globalsOutput += `\n  Group: ${groupName}`;

		for (const [optionName, option] of Object.entries(group)) {

			globalsOutput += `\n    ${optionName}:`;

			const optionPath = `globals.${groupName}.${optionName}` as const;
			const description = describe(optionPath, option);
			if (description) globalsOutput += `\n      Description: ${description}`;

			if (option.env) globalsOutput += `\n      env: ${option.env}`;

			if (option.cli && option.cli.length > 0) {

				globalsOutput += `\n      flags:`;

				for (const flag of option.cli) {
					const flagDescription = describe(`${optionPath}.cli.${flag.long}`, flag);
					globalsOutput += `\n${renderFlagInline(flag, 8, flagDescription)}`;
				}
			}
		}

	}
	sections.push(globalsOutput);


	const modules = snapshot.modules.modules;
	const modulesHeader = `Modules:`

	let modulesOutput = modulesHeader;

	// Shift every line of a rendered block by `depth - 1` levels, so
	// sub-modules render under their container.
	const shift = (text: string, depth: number): string => {
		const extra = "  ".repeat(depth - 1);
		return text.split("\n").map(line => line === "" ? line : extra + line).join("\n");
	};

	const renderModule = (
		moduleName: string,
		module: DeepReadonly<ModuleInfos>,
		modulePath: `modules.${string}`,
		depth: number
	): string => {
		let output = shift(`  ${moduleName}:`, depth);
		const description = describe(modulePath, module);
		if (description) output += "\n" + shift(`    Description: ${description}`, depth);
		if (module.modules) {
			output += "\n" + shift(`    Type: Container Module`, depth);
			for (const [subModuleName, subModule] of Object.entries(module.modules)) {
				output += "\n" + renderModule(subModuleName, subModule, `${modulePath}.modules.${subModuleName}`, depth + 1);
			}
		}
		if (module.defaultAction) {
			const action = module.defaultAction["__defaultAction__"];
			output += "\n" + shift(`    Type: Default Action Module`, depth);
			const actionDescription = describe(`${modulePath}.defaultAction.__defaultAction__`, action);
			output += "\n" + shift(renderFullAction('', action, actionDescription), depth);
		}
		if (module.actions) {
			output += "\n" + shift(`    Type: Multi Actions Module`, depth);
			for (const [actionName, action] of Object.entries(module.actions)) {
				const actionDescription = describe(`${modulePath}.actions.${actionName}`, action);
				output += "\n" + shift(renderFullAction(actionName, action, actionDescription), depth + 1);
			}
		}
		return output;
	};

	for (const moduleEntry of Object.entries(modules)) {
		const [moduleName, module]: [string, DeepReadonly<ModuleInfos>] = moduleEntry;
		modulesOutput += "\n" + renderModule(moduleName, module, `modules.${moduleName}`, 1);
	}

	sections.push(modulesOutput);

	return renderSections(sections);

}
