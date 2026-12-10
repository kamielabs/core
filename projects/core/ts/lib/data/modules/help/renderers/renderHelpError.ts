import { HelpErrorRoute } from "@data/modules/help";
import { moduleCommand } from "../shared/helpDescriptions";

export function renderHelpError(helpCli: string, help: HelpErrorRoute): string {

	const errPrefix = "Help Error:";
	// Module paths are shown as typed on the command line.
	const module = "module" in help ? moduleCommand(help.module) : "";

	switch (help.route) {
		case 'stageEnvNotFound': {
			const stageHelp = `List Stage Envs -> ${helpCli} -S`;
			return `${errPrefix} Invalid Stage Env "${help.env}"\n${stageHelp}`;
		}
		case 'globalFlagNotFound': {
			const globalsHelp = `List Global Flags -> $ ${helpCli} -G`;
			return `${errPrefix} Invalid Global Flag "${help.flag}"\n${globalsHelp}`;
		}
		case 'moduleNotFound': {
			const moduleHelp = `List Modules -> $ ${helpCli} -M`;
			// Shown as typed: an unknown keyword path is not a canonical path.
			return `${errPrefix} Invalid Module Name "${help.module}"\n${moduleHelp}`;
		}
		case 'moduleFlagNotFound': {
			const moduleFlagHelp = `List Module Flags -> $ ${helpCli} ${module}`;
			return `${errPrefix} Invalid Module Flag "${help.flag}" (Module:${module})\n${moduleFlagHelp}`;
		}
		case 'actionNotSupported': {
			const defaultModuleHelp = `Module Help -> ${helpCli} ${module}`;
			return `${errPrefix} Unsupported named action for module "${module}"\n${defaultModuleHelp}`;
		}
		case 'actionNotFound': {
			const actionHelp = `List Module Actions -> $ ${helpCli} ${module}`;
			return `${errPrefix} Invalid Action Name "${help.action}" (Module:${module})\n${actionHelp}`;
		}
		case 'actionFlagNotFound': {
			const actionLabel = help.action === "__defaultAction__" ? '' : ` ${help.action}`;
			const actionFlagHelp = `List Action Flags -> $ ${helpCli} ${module}${actionLabel}`;
			return `${errPrefix} Invalid Action Flag "${help.flag}" (Module/Action:${module}${actionLabel})\n${actionFlagHelp}`;
		}
		case 'helpFlagConflictError': {
			return `${errPrefix} help flags cannot be combined`;
		}
		case 'notAflagError': {
			return `${errPrefix} Invalid Flag "${help.flag}" : flags must start by '-'`;
		}
	}
}
