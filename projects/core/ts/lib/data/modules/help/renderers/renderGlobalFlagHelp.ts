import { Snapshot } from "@data/modules/help";
import { renderFlagInline, renderSections } from "@data/modules/help/shared";
import type { HelpDescription } from "../shared/helpDescriptions";

export function renderGlobalFlagHelp(snapshot: Snapshot, groupName: string, optionName: string, describe: HelpDescription): string {

	const option = snapshot.globals.options[groupName]![optionName]!;



	let header = `Global Option Help: ${optionName}`
	header += `\nGroup: ${groupName}`
	if (option.env) header += `\nEnv Var: ${option.env}`

	const sections: string[] = [];
	sections.push(header);

	let flagsOutput: string | undefined = undefined;

	const flags = option.cli
		? Array.isArray(option.cli)
			? option.cli
			: [option.cli]
		: [];

	if (flags.length > 0) {
		flagsOutput = `Available Flags:`;

		for (const flag of flags) {
			const description = describe(
				`globals.${groupName}.${optionName}.cli.${flag.long}`,
				flag
			);

			flagsOutput += "\n" + renderFlagInline(flag, 2, description);
		}
	}

	if (flagsOutput) sections.push(flagsOutput);

	return renderSections(sections);
}
