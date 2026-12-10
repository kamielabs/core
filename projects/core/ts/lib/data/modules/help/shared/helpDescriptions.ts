import type {
	DeepReadonly,
	ModuleInfos
} from "@types";

type DescriptionPath = `${"stages" | "globals" | "modules"}.${string}`;

export type HelpDescription = (
	path: DescriptionPath,
	declaration: { readonly description?: string | undefined }
) => string | undefined;

/**
 * Description path of a module from its canonical dotted path:
 * sub-modules live under their container's `modules` branch
 * ("workspaces.exclusions" → "modules.workspaces.modules.exclusions").
 */
export function moduleDescriptionPath(modulePath: string): `modules.${string}` {
	return `modules.${modulePath.split(".").join(".modules.")}`;
}

/**
 * Command line form of a canonical module path: one keyword per
 * level, as typed after the script or after `help`
 * ("workspaces.exclusions" → "workspaces exclusions").
 */
export function moduleCommand(modulePath: string): string {
	return modulePath.split(".").join(" ");
}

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
	return `${moduleDescriptionPath(moduleName)}.${branch}.${actionName}`;
}
