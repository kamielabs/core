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

	for (const moduleEntry of Object.entries(modules)) {
		const [moduleName, module]: [string, DeepReadonly<ModuleInfos>] = moduleEntry;
		modulesOutput += `\n  ${moduleName}:`
		const modulePath = `modules.${moduleName}` as const;
		const description = describe(modulePath, module);
		if (description) modulesOutput += `\n    Description: ${description}`;
		if (module.defaultAction) {
			const action = module.defaultAction["__defaultAction__"];
			modulesOutput += `\n    Type: Default Action Module`;
			const actionDescription = describe(`${modulePath}.defaultAction.__defaultAction__`, action);
			modulesOutput += `\n${renderFullAction('', action, actionDescription)}`;
		}
		if (module.actions) {
			for (const [actionName, action] of Object.entries(module.actions)) {
				modulesOutput += `\n    Type: Multi Actions Module`;
				const actionDescription = describe(`${modulePath}.actions.${actionName}`, action);
				modulesOutput += `\n${renderFullAction(actionName, action, actionDescription)}`;
			}
		}
	}

	sections.push(modulesOutput);

	return renderSections(sections);

}
