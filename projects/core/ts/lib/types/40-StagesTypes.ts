import { BuiltinStages, FinalStages } from "@data";
import {
	Option,
	OptionDefault,
	ParsedOptionValue,
	WidenLiteral
} from "@types";

// -----------------------------------------------------
// STAGE DECLARATIONS
// -----------------------------------------------------

/**
 * Stage option declaration.
 *
 * A stage option is declared from:
 * - an ENV variable name (`env`)
 * - a default value (`default`)
 * - an optional description
 *
 * At declaration time, the option keeps its source type.
 * At runtime, the option is resolved to a concrete value.
 */
export type StageOption = Option<string, OptionDefault>;

/**
 * Dictionary of declarative stage options.
 *
 * Keys are logical option names within the stage declaration.
 */
export type StageOptions = Record<string, StageOption>;

/**
 * Declarative shape of a stage.
 *
 * - `file`: associated environment file.
 * - `localesDir`: optional directory containing locale catalogs.
 * - `options`: declarative stage options.
 *
 * File and locale configuration remain separate from options
 * because they describe external stage resources.
 *
 * Builtin stage extensions extend the existing option dictionary.
 * Custom stages must declare their own environment file.
 */
export type StageShape = {
	file?: string;
	localesDir?: string;
	options: StageOptions;
};

/**
 * Dictionary of declarative stages indexed by their canonical names.
 */
export type CoreStagesShape = {
	[stageName: string]: StageShape;
};

// -----------------------------------------------------
// ENVIRONMENT INDEX
// -----------------------------------------------------

/**
 * Environment variable binding within a stage declaration.
 *
 * Identifies both the owning stage and the associated logical option.
 */
export interface StageEnvIndexEntry {
	/** Canonical environment variable name. */
	env: string;

	/** Stage owning the environment variable declaration. */
	stageName: string;

	/** Logical option associated with the environment variable. */
	optionName: string;
}

/**
 * Environment variable declarations indexed by stage
 * and canonical environment variable name.
 *
 * Used to detect duplicate stage environment bindings
 * and collisions with global environment bindings.
 */
export interface StageEnvIndex {
	byStage: Record<
		string,
		{
			byEnv: Record<string, StageEnvIndexEntry>;
		}
	>;
}

// -----------------------------------------------------
// DECLARATIVE STAGE REGISTRY
// -----------------------------------------------------

/**
 * Final declarative stage registry owned by StagesManager.
 *
 * Contains the merged builtin and custom stages and their
 * environment variable lookup index.
 *
 * Stage declarations are directly accessible by their names.
 */
export type CoreStagesShapeDecl<
	TStages extends CoreStagesShape
> = {
	stages: FinalStages<TStages>;
	envIndex: StageEnvIndex;
};

// -----------------------------------------------------
// RUNTIME STAGE STATE
// -----------------------------------------------------

/**
 * Mutable stage state used during resolution and hook execution.
 */
export type RuntimeStageDraft = {
	/** Internal name of the active stage. */
	name: string;

	/** Environment file associated with the active stage. */
	file: string;

	/** Optional directory containing external locale catalogs. */
	localesDir?: string;

	/** Resolved stage option values. */
	options: Record<string, ParsedOptionValue>;
};

/**
 * Immutable stage facts finalized after stage resolution.
 */
export type RuntimeStageFacts = {
	/** Internal name of the active stage. */
	readonly name: string;

	/** Environment file associated with the active stage. */
	readonly file: string;

	/** Optional directory containing external locale catalogs. */
	readonly localesDir?: string;

	/** Final resolved stage option values. */
	readonly options: Readonly<Record<string, ParsedOptionValue>>;
};

// -----------------------------------------------------
// STAGE KEY PROJECTIONS
// -----------------------------------------------------

/**
 * Builtin stage keys available in the final stages dictionary.
 *
 * Extensions supplied by the developer do not change
 * the builtin identity of a stage.
 */
export type BuiltinStageKey<
	TStages extends CoreStagesShape
> = Extract<
	keyof FinalStages<TStages>,
	keyof BuiltinStages
>;

/**
 * Custom stage keys declared by the developer.
 *
 * Builtin stage extensions are excluded because they remain
 * builtin stages and use builtin hook registration.
 */
export type CustomStageKey<
	TStages extends CoreStagesShape
> = Exclude<
	keyof TStages,
	keyof BuiltinStages
>;

// -----------------------------------------------------
// STAGE OPTION PROJECTIONS
// -----------------------------------------------------

/**
 * Extract resolved runtime options from a stage declaration.
 *
 * Declaration keys are preserved, while default value types
 * are widened to their runtime primitive counterparts.
 *
 * Existing declaration property modifiers are preserved.
 */
export type ExtractStageOptions<T> =
	T extends { options: infer OPT extends StageOptions }
	? {
		[K in keyof OPT]:
		OPT[K] extends Option<string, infer D>
		? WidenLiteral<D>
		: ParsedOptionValue;
	}
	: {};

/**
 * Resolved option types of the builtin default stage.
 *
 * Only builtin options are included.
 * Options added through custom stage extensions are excluded.
 *
 * Consumers may use Partial to express selective overrides.
 */
export type DefaultStageOptions =
	ExtractStageOptions<BuiltinStages["default"]>;

/**
 * Resolved options shape for a builtin stage hook.
 *
 * Includes builtin options and any additional options declared
 * through a custom extension of the builtin stage.
 */
export type BuiltinStageOptions<
	TStages extends CoreStagesShape,
	K extends BuiltinStageKey<TStages>
> = ExtractStageOptions<FinalStages<TStages>[K]>;

/**
 * Resolved options shape for a custom stage hook.
 *
 * Option keys are inferred exclusively from the corresponding
 * custom stage declaration.
 */
export type CustomStageOptions<
	TStages extends CoreStagesShape,
	K extends CustomStageKey<TStages>
> = ExtractStageOptions<TStages[K]>;
