import {
	I18nTranslations,
	LocaleCatalogValidation
} from "@types";


export class I18nHelpers {
	private static readonly _PLACEHOLDER_PATTERN = /\{(.*?)\}/g;
	private constructor() { }

	public static create(): I18nHelpers {
		return new I18nHelpers();
	}

	private _isRecord(
		value: unknown
	): value is Record<string, unknown> {
		return value !== null
			&& typeof value === "object"
			&& !Array.isArray(value);
	}

	private _placeholderNames(text: string): Set<string> {
		const names = new Set<string>();

		for (const match of text.matchAll(I18nHelpers._PLACEHOLDER_PATTERN)) {
			names.add(match[1]!);
		}

		return names;
	}

	public validateLocaleCatalog(
		candidate: unknown,
		source: I18nTranslations
	): LocaleCatalogValidation {

		const sections = [
			"events",
			"declarations",
			"texts"
		] as const;

		if (
			!this._isRecord(candidate)
			|| Object.keys(candidate).length !== sections.length
		) {
			return {
				ok: false,
				code: "invalid_catalog_shape"
			};
		}

		const translations: Record<
			keyof I18nTranslations,
			Record<string, string>
		> = {
			events: Object.create(null),
			declarations: Object.create(null),
			texts: Object.create(null)
		};

		for (const section of sections) {

			const dictionary = candidate[section];

			if (
				!Object.hasOwn(candidate, section)
				|| !this._isRecord(dictionary)
			) {
				return {
					ok: false,
					code: "invalid_catalog_shape",
					section
				};
			}

			const sourceDictionary = source[section];

			for (const key of Object.keys(sourceDictionary)) {

				if (!Object.hasOwn(dictionary, key)) {
					return {
						ok: false,
						code: "missing_translation_key",
						section,
						key
					};
				}

				const value = dictionary[key];

				if (typeof value !== "string") {
					return {
						ok: false,
						code: "invalid_translation_value",
						section,
						key
					};
				}

				if (section !== "declarations") {

					const expected =
						this._placeholderNames(sourceDictionary[key]!);

					const actual =
						this._placeholderNames(value);

					if (
						actual.size !== expected.size
						|| ![...expected].every(name => actual.has(name))
					) {
						return {
							ok: false,
							code: "invalid_translation_placeholders",
							section,
							key
						};
					}
				}

				translations[section][key] = value;
			}

			for (const key of Object.keys(dictionary)) {

				if (!Object.hasOwn(sourceDictionary, key)) {
					return {
						ok: false,
						code: "unknown_translation_key",
						section,
						key
					};
				}
			}
		}

		return {
			ok: true,
			translations
		};
	}

	public inject(
		text: string,
		values?: Record<string, string>
	): string {

		if (!values) return text;

		return text.replace(
			I18nHelpers._PLACEHOLDER_PATTERN,
			(_match, key) => {
				if (Object.hasOwn(values, key)) {
					return values[key]!;
				}

				return `{${key}}`;
			}
		);
	}
}
