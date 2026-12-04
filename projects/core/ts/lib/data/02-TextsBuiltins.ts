import { CoreTextsShape } from "@types";

/**
 * Builtin Static Texts Declaration keys for Translations
 */
export const BUILTIN_TEXTS = {
	helpOptionsTitle: "Text Text Builtin Help",
	versionCliLine: "Version: {version}",
	versionPoweredBy: "Powered by kamie-oss/core@{coreVersion}",
} as const satisfies CoreTextsShape;


export type BuiltinTexts = typeof BUILTIN_TEXTS;
export type FinalTexts<TTexts extends CoreTextsShape> = BuiltinTexts & TTexts;

