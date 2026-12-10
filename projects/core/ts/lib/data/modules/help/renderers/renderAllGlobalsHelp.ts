import { Snapshot } from "@data/modules/help";
import { renderFlagInline, renderSections } from "@data/modules/help/shared";
import type { HelpDescription } from "../shared/helpDescriptions";

export function renderAllGlobalsHelp(snapshot: Snapshot, helpCli: string, describe: HelpDescription): string {

	const globals = snapshot.globals.options;

	const sections: string[] = [];
	const header = `All Global Options Help`
	const details = `Details:\n  ${helpCli} --global=<--flag/GLOBAL_ENV>`;
	sections.push(header, details);

	for (const [groupName, group] of Object.entries(globals)) {

		let groupOutput = `Group: ${groupName}`;

		for (const [optionName, option] of Object.entries(group)) {

			groupOutput += `\n  ${optionName}:`;

			if (option.env) groupOutput += `\n    env: ${option.env}`;

			const flags = option.cli
				? Array.isArray(option.cli)
					? option.cli
					: [option.cli]
				: [];

			if (flags.length > 0) {

				groupOutput += `\n    flags:`;

				for (const flag of flags) {

					const description = describe(
						`globals.${groupName}.${optionName}.cli.${flag.long}`,
						flag
					);

					groupOutput += `\n${renderFlagInline(flag, 6, description)}`;
				}
			}
		}

		sections.push(groupOutput);
	}

	const output = renderSections(sections);

	return output;
}
