import type {
	CLIFlag,
	ParsedOptionValue,
	RuntimeGlobalsDraft,
	RuntimeGlobalsFacts
} from "@types";

// -----------------------------------------------------
// PARSING LIFECYCLE
// -----------------------------------------------------

/**
 * Procedural phases of CLI parsing.
 *
 * The current phase determines which parsing operation
 * may be executed and which token category is expected.
 *
 * The parser progresses through the applicable phases
 * without rewinding or replaying previously consumed tokens.
 */
export type ParserPhase =
	| "init"
	| "globalFlags"
	| "module"
	| "moduleFlags"
	| "action"
	| "actionFlags"
	| "args"
	| "done";

// -----------------------------------------------------
// FLAG INDEXING
// -----------------------------------------------------

/**
 * Indexed representation of a declared CLI flag.
 *
 * Associates an accepted flag spelling with its declaration
 * and the logical option it targets.
 *
 * Canonical flag names, short names and aliases may produce
 * distinct index entries targeting the same declaration.
 */
export interface IndexedFlag {
	/** Accepted flag name without its CLI prefix. */
	key: string;

	/** Accepted flag spelling including its CLI prefix. */
	raw: string;

	/** Flag spelling category. */
	kind: "long" | "short";

	/** Logical name of the associated option. */
	optionName: string;

	/** Group associated with the option. */
	groupName: string;

	/** Associated declarative CLI flag. */
	cliOption: CLIFlag;
}

/**
 * Flat lookup index of accepted CLI flag spellings.
 *
 * Keys include their CLI prefixes, such as "--verbose" or "-v".
 * Canonical names and aliases resolve to their indexed declarations.
 */
export interface FlagIndex {
	byKey: Record<string, IndexedFlag>;
}

/**
 * Provides the FlagIndex of the module selected by the parser.
 *
 * Called once the module keyword is resolved, so only the flags
 * declared by that module are accepted in the module flags phase.
 */
export type ModuleFlagIndexResolver = (moduleName: string) => FlagIndex;

/**
 * Provides the FlagIndex of the action selected by the parser.
 *
 * Called once the action keyword (or defaultAction) is resolved, so
 * only the flags declared by that action are accepted in the action
 * flags phase.
 */
export type ActionFlagIndexResolver = (moduleName: string, actionName: string) => FlagIndex;

/**
 * Determines how parsed flag values are indexed.
 *
 * - `long`: canonical long flag name, used by modules and actions.
 * - `optionName`: logical option name, used by globals.
 */
export type FlagRuntimeKeyMode = "long" | "optionName";

// -----------------------------------------------------
// TOKEN PARSING
// -----------------------------------------------------

/**
 * Metadata associating a parsed flag value with its
 * declarative group and logical option.
 *
 * Preserved alongside parsed values for downstream resolution.
 */
export interface ParsedFlagMeta {
	groupName: string;
	optionName: string;
}

/**
 * Result of parsing an individual CLI flag token.
 *
 * Variants:
 * - `unknown`: token could not be resolved to a known flag.
 * - `single`: token resolved to one indexed flag.
 * - `group`: token resolved to a group of short flags.
 *
 * Optional values contain user-provided strings before
 * runtime value resolution.
 */
export type ParsedFlagToken =
	| {
		kind: "unknown";
		token: string;
	}
	| {
		kind: "single";
		token: string;
		entry: IndexedFlag;
		value?: string;
	}
	| {
		kind: "group";
		token: string;
		entries: Array<{
			entry: IndexedFlag;
			value?: string;
		}>;
	};

// -----------------------------------------------------
// PARSING PHASE RESULTS
// -----------------------------------------------------

/**
 * Result of a flag parsing phase.
 *
 * Contains resolved flag values and their associated
 * declarative metadata.
 *
 * Value and metadata keys follow the selected
 * FlagRuntimeKeyMode.
 */
export interface FlagsPhaseResult {
	/** Cursor position after the parsing phase. */
	cursor: number;

	/** Indicates whether structured token parsing must stop. */
	stopParsing: boolean;

	/** Resolved flag values. */
	values: Record<string, ParsedOptionValue>;

	/** Metadata associated with the resolved values. */
	meta: Record<string, ParsedFlagMeta>;
}

/**
 * Result of parsing a module or action keyword.
 *
 * The value is absent when no keyword has been resolved.
 */
export interface KeywordPhaseResult {
	/** Cursor position after the parsing phase. */
	cursor: number;

	/** Indicates whether structured token parsing must stop. */
	stopParsing: boolean;

	/** Resolved input keyword, when available. */
	value?: string;
}

/**
 * Result of collecting positional CLI arguments.
 *
 * Contains the remaining arguments collected during
 * the final procedural parsing phase.
 */
export interface ArgsPhaseResult {
	/** Cursor position after argument collection. */
	cursor: number;

	/** Collected positional arguments. */
	args: string[];
}

// -----------------------------------------------------
// PARSER STATE AND SNAPSHOTS
// -----------------------------------------------------

/**
 * Mutable CLI parsing context.
 *
 * Populated progressively during the applicable parsing
 * phases. Properties remain optional because not every
 * parsing route resolves every token category.
 *
 * This context belongs to the parser draft and is not
 * a finalized Core runtime contract.
 */
export interface RuntimeCliContext {
	globals?: RuntimeGlobalsDraft;
	module?: string;
	moduleOptions?: Record<string, ParsedOptionValue>;
	action?: string | undefined;
	actionOptions?: Record<string, ParsedOptionValue>;
	args?: string[];
}

/**
 * Mutable aggregate result of CLI parsing.
 *
 * Accumulates parsed CLI data and ignored tokens
 * throughout the procedural parser lifecycle.
 *
 * Used as the source for immutable parser snapshots.
 */
export interface ParsedCliContextResult {
	context: RuntimeCliContext;
	ignored: string[];
}

/**
 * Immutable snapshot of the current parsed CLI data.
 *
 * Snapshots are independently cloned and frozen as
 * parsing progresses. A snapshot may represent a partial
 * result without being mutable or incomplete for its phase.
 *
 * The final snapshot is temporarily exposed through
 * the finalized Core runtime until parser diagnostics
 * are fully event-driven.
 */
export interface RuntimeParserFacts {
	readonly context: {
		readonly globals?: RuntimeGlobalsFacts;
		readonly module?: string;
		readonly moduleOptions?: Readonly<Record<string, ParsedOptionValue>>;
		readonly action?: string | undefined;
		readonly actionOptions?: Readonly<Record<string, ParsedOptionValue>>;
		readonly args?: readonly string[];
	};

	readonly ignored: readonly string[];
}
