import type {
	CoreHelpers,
	I18nHelpers,
	ModulesHelpers,
	ParserHelpers
} from "@helpers";

import type { CoreProviders } from "@providers";

/**
 * Internal Core helper components container.
 *
 * Groups reusable utility components used throughout
 * Core construction and runtime execution.
 */
export interface HelpersContext {

	/** Shared Core utilities. */
	core: CoreHelpers;

	/** Command-line parsing utilities. */
	parser: ParserHelpers;

	/** Module and action declaration utilities. */
	modules: ModulesHelpers;

	/** Internationalization validation and text utilities. */
	i18n: I18nHelpers;
}

/**
 * Internal dependency context required by CoreHelpers.
 *
 * Provides access to the Core system and utility providers.
 */
export type CoreHelpersContext = {
	providers: CoreProviders;
};

/**
 * Path resolution method exposed through developer hook tools.
 *
 * Derived directly from CoreHelpers to preserve the
 * canonical method signature.
 */
export type ResolvePathHelperMethod = CoreHelpers["resolvePath"];
