import { HelpErrorRoute } from "@data/modules/help";

export function renderHelpError(helpCli: string, help: HelpErrorRoute): string {

	const errPrefix = "Help Error:";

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
			return `${errPrefix} Invalid Module Name "${help.module}"\n${moduleHelp}`;
		}
		case 'moduleFlagNotFound': {
			const moduleFlagHelp = `List Module Flags -> $ ${helpCli} ${help.module}`;
			return `${errPrefix} Invalid Module Flag "${help.flag}" (Module:${help.module})\n${moduleFlagHelp}`;
		}
		case 'actionNotSupported': {
			const defaultModuleHelp = `Module Help -> ${helpCli} ${help.module}`;
			return `${errPrefix} Unsupported named action for module "${help.module}"\n${defaultModuleHelp}`;
		}
		case 'actionNotFound': {
			const actionHelp = `List Module Actions -> $ ${helpCli} ${help.module}`;
			return `${errPrefix} Invalid Action Name "${help.action}" (Module:${help.module})\n${actionHelp}`;
		}
		case 'actionFlagNotFound': {
			const actionLabel = help.action === "__defaultAction__" ? '' : ` ${help.action}`;
			const actionFlagHelp = `List Action Flags -> $ ${helpCli} ${help.module}${actionLabel}`;
			return `${errPrefix} Invalid Action Flag "${help.flag}" (Module/Action:${help.module}${actionLabel})\n${actionFlagHelp}`;
		}
		case 'helpFlagConflictError': {
			return `${errPrefix} help flags cannot be combined`;
		}
		case 'notAflagError': {
			return `${errPrefix} Invalid Flag "${help.flag}" : flags must start by '-'`;
		}
	}
}
