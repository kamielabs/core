import { Snapshot } from "@data/modules/help";
import { renderSections } from "@data/modules/help/shared";
import type { HelpDescription } from "../shared/helpDescriptions";

export function renderStageEnvHelp(snapshot: Snapshot, stage: string, env: string, describe: HelpDescription): string {

	const sections: string[] = [];

	const stageOptionIndex = snapshot.stages.envIndex.byStage[stage]!.byEnv[env]!
	const stageOption = snapshot.stages.stages[stage]!.options[stageOptionIndex.optionName]!
	let header = `Stage Env Help:`
	header += `\n  ${stageOptionIndex.optionName}`
	const description = describe(`stages.${stage}.options.${stageOptionIndex.optionName}`, stageOption);
	header += description ? `: ${description}` : "";

	sections.push(header);

	const optionOutput = `Env: ${stageOption.env}\nDefault: '${stageOption.default}'`

	sections.push(optionOutput)

	return renderSections(sections);
}
