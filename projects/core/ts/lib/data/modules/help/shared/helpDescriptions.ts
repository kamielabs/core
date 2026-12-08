import type {
	DeepReadonly,
	ModuleInfos
} from "@types";

type DescriptionPath = `${"stages" | "globals" | "modules"}.${string}`;

export type HelpDescription = (
	path: DescriptionPath,
	declaration: { readonly description?: string | undefined }
) => string | undefined;

export function helpActionPath(
	moduleName: string,
	actionName: string,
	module: DeepReadonly<ModuleInfos>
): `modules.${string}` {
	const branch =
		actionName === "__defaultAction__" && module.defaultAction !== undefined
			? "defaultAction"
			: actionName === "__singleAction__" && module.singleAction !== undefined
				? "singleAction"
				: "actions";
	return `modules.${moduleName}.${branch}.${actionName}`;
}
