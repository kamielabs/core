import type { I18nTranslations } from "@types";

const SECTIONS = ["events", "declarations", "texts"] as const;
type Section = typeof SECTIONS[number];

// Keep this pattern shared with I18nManager._inject.
export const I18N_PLACEHOLDER_PATTERN = /\{(.*?)\}/g;

type CatalogRejection = {
	ok: false;
	code:
		| "invalid_catalog_shape"
		| "missing_translation_key"
		| "unknown_translation_key"
		| "invalid_translation_value"
		| "invalid_translation_placeholders";
	section?: Section;
	key?: string;
};

export type LocaleCatalogValidation =
	| { ok: true; translations: I18nTranslations }
	| CatalogRejection;

function isRecord(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

function placeholderNames(text: string): Set<string> {
	const names = new Set<string>();
	for (const match of text.matchAll(I18N_PLACEHOLDER_PATTERN)) {
		names.add(match[1]!);
	}
	return names;
}

function hasSamePlaceholders(source: string, translation: string): boolean {
	const expected = placeholderNames(source);
	const actual = placeholderNames(translation);
	return actual.size === expected.size && [...expected].every(name => actual.has(name));
}

function createDictionary(): Record<string, string> {
	return Object.create(null);
}

/**
 * Validate parsed JSON against the complete embedded source catalog.
 * The returned dictionaries are independent of the parsed object and the source.
 */
export function validateLocaleCatalog(candidate: unknown, source: I18nTranslations): LocaleCatalogValidation {
	if (!isRecord(candidate) || Object.keys(candidate).length !== SECTIONS.length) {
		return { ok: false, code: "invalid_catalog_shape" };
	}

	const translations: Record<Section, Record<string, string>> = {
		events: createDictionary(),
		declarations: createDictionary(),
		texts: createDictionary()
	};

	for (const section of SECTIONS) {
		const dictionary = candidate[section];
		if (!Object.hasOwn(candidate, section) || !isRecord(dictionary)) {
			return { ok: false, code: "invalid_catalog_shape", section };
		}

		const sourceDictionary = source[section];
		for (const key of Object.keys(sourceDictionary)) {
			if (!Object.hasOwn(dictionary, key)) {
				return { ok: false, code: "missing_translation_key", section, key };
			}

			const value = dictionary[key];
			if (typeof value !== "string") {
				return { ok: false, code: "invalid_translation_value", section, key };
			}

			// A source key discovered above always has a string value.
			if (section !== "declarations" && !hasSamePlaceholders(sourceDictionary[key]!, value)) {
				return { ok: false, code: "invalid_translation_placeholders", section, key };
			}

			translations[section][key] = value;
		}

		for (const key of Object.keys(dictionary)) {
			if (!Object.hasOwn(sourceDictionary, key)) {
				return { ok: false, code: "unknown_translation_key", section, key };
			}
		}
	}

	return { ok: true, translations };
}
