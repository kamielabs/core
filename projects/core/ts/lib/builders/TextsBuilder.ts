import { BUILTIN_TEXTS, FinalTexts } from "@data";
import { CoreError } from "@helpers";
import { CoreTextsShape } from "@types";

export function buildTexts<TCustom extends CoreTextsShape = {}>(
	custom?: TCustom
): FinalTexts<TCustom> {
	for (const key of Object.keys(custom ?? {})) {
		if (Object.hasOwn(BUILTIN_TEXTS, key)) {
			throw new CoreError(
				"i18nMessageDuplicated",
				`Text "${key}" already exists as a builtin`
			);
		}
	}

	return {
		...BUILTIN_TEXTS,
		...(custom ?? {}),
	} as FinalTexts<TCustom>;
}
