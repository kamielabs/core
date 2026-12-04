import { CoreTranslationsShape } from "@types";
import {
	BUILTIN_EN_EVENT_TRANSLATIONS,
} from "@locales";

export const BUILTIN_TRANSLATIONS = {
	...BUILTIN_EN_EVENT_TRANSLATIONS
} as const satisfies CoreTranslationsShape;

