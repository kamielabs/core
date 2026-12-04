import { CoreHelpers, I18nHelpers, ModulesHelpers, ParserHelpers } from "@helpers";
import { CoreProviders } from "@providers";

// Context of the core CLI to define all helpers
export interface HelpersContext {
	core: CoreHelpers
	parser: ParserHelpers
	modules: ModulesHelpers
	i18n: I18nHelpers
}

// Context for the CoreHelpers Class
export type CoreHelpersContext = {
	providers: CoreProviders
}

export type ResolvePathHelperMethod = CoreHelpers["resolvePath"];

