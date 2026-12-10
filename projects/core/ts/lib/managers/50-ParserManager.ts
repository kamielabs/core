import { Context } from "@contexts";
import { MODULES_MAX_DEPTH } from "@data";

import {
	CoreEventsShape,
	CoreStagesShape,
	CoreGlobalsShape,
	CoreModulesShape,
	ParserPhase,
	FlagIndex,
	ModuleFlagIndexResolver,
	ActionFlagIndexResolver,
	RuntimeCliContext,
	ParsedCliContextResult,
	ModuleIndex,
	ActionIndex,
	RuntimeAppShape,
	CoreChannelsShape,
	CoreTextsShape,
	RuntimeParserFacts
} from "@types";

/**
 * TODO: V0.1: Lot of things to do still to make this class perfect, but we keep it as it , only bugs if exists rn
 *
 * TODO: V2.0: Externalize ParserIssues to a new event kind (today we have signal, message), named parser
 *
 * TODO: V2.0: this event kind will be only internal, not customizable and only can be viewed in runtime events already done
 *
 * TODO: V2.0: it will allows to juste extend our system , keep a specific dict format for eventing parsingIssues, and even get a specific behavior for this kind in the eventsManager,
 */

/**
 * ParserManager
 *
 * Centralized CLI parsing engine.
 *
 * Responsibilities:
 * - Parse raw CLI tokens into structured runtime context
 * - Orchestrate parsing phases (globals → module → action → args)
 * - Delegate parsing logic to specialized helpers
 * - Collect parsing issues (non-fatal errors)
 * - Maintain parsing state (cursor, phase, stop flag)
 * - Accumulate parsed data in a mutable ParsedCliContextResult
 * - Publish immutable RuntimeParserFacts snapshots as parsing progresses
 *
 * Core design:
 * - Single-pass, left-to-right parsing
 * - Phase-driven parsing (strict lifecycle)
 * - Deterministic and predictable behavior
 * - No backtracking
 * - Long-lived lifecycle spanning from post-stages initialization to final runtime resolution
 *
 * Parsing phases:
 * - init → initialization
 * - globalFlags → parse global CLI flags
 * - module → parse module keyword
 * - moduleFlags → parse module flags (if allowed)
 * - action → resolve action (default or explicit)
 * - actionFlags → parse action flags
 * - args → collect remaining arguments
 * - done → parsing complete
 *
 * Special behaviors:
 * - "--" stop token is handled by helpers (stopParsing flag)
 * - Declarative global module entry points are recognized during global flag parsing
 * - Builtin module entry points belong to the reserved "core" global group
 * - Custom module entry points belong to the reserved "actions" global group
 * - Encountering a global module entry point ends global flag parsing
 * - Global module selection is resolved by ModulesManager from finalized globals
 * - Selected global modules bypass explicit module keyword parsing
 * - Default action modules skip module flag parsing and explicit action selection
 * - Single-action runtimes without a selected global module skip directly to args
 *
 * Output structure:
 * - context → structured CLI input (globals, module, action, args)
 * - issues → non-fatal parsing errors
 * - ignored → tokens not processed (reserved for future use)
 *
 * Design principles:
 * - Strict separation of phases
 * - Helpers contain parsing logic, manager orchestrates flow
 * - `resolved` is intentionally refreshed phase by phase
 * - No mutation after finalize()
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export class ParserManager<
	TEvents extends CoreEventsShape,
	TChannels extends CoreChannelsShape,
	TStages extends CoreStagesShape,
	TGlobals extends CoreGlobalsShape,
	TModules extends CoreModulesShape,
	TTexts extends CoreTextsShape,
	TApp extends RuntimeAppShape
> {

	private _ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>;

	/**
	 * Mutable parsing result accumulated throughout
	 * the procedural parser lifecycle.
	 *
	 * - context → parsed CLI structure
	 * - ignored → unused tokens
	 * - issues → non-fatal parsing problems
	 */
	private _draft: ParsedCliContextResult | undefined = {
		context: {},
		ignored: [],
	};

	private _resolved?: RuntimeParserFacts;

	/**
	 * Raw CLI tokens extracted from process arguments.
	 */
	private tokens: string[] = [];

	/**
	 * Current parsing cursor (index in tokens array).
	 */
	private cursor = 0;

	/**
	 * Current parser phase.
	 */
	private phase: ParserPhase = "init";

	/**
	 * Stop flag triggered by parsing helpers (e.g. "--").
	 */
	private stop = false;

	/**
	 * Constructor.
	 *
	 * @param ctx - Global execution context
	 */
	private constructor(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>
	) {
		this._ctx = ctx;
	}

	public static create<
		TEvents extends CoreEventsShape,
		TChannels extends CoreChannelsShape,
		TStages extends CoreStagesShape,
		TGlobals extends CoreGlobalsShape,
		TModules extends CoreModulesShape,
		TTexts extends CoreTextsShape,
		TApp extends RuntimeAppShape
	>(
		ctx: Context<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp>,
	): ParserManager<TEvents, TChannels, TStages, TGlobals, TModules, TTexts, TApp> {
		return new ParserManager(ctx);
	}

	public init: () => Promise<void> = async (): Promise<void> => { };

	/**
	 * Return the current mutable parser draft.
	 *
	 * Used internally during parsing and diagnostic
	 * generation before the next snapshot is published.
	 *
	 * The draft remains available until finalize()
	 * completes the parser lifecycle.
	 */
	public getDraft(): ParsedCliContextResult {
		if (!this._draft) {
			this._ctx.events.throw('parserMissingDraft');
		}
		return this._draft;
	}

	private _clearDraft() {
		this._draft = undefined;
	}


	/**
	 * Freeze and publish a detached parser snapshot.
	 *
	 * The supplied state must be independent of the
	 * mutable parser draft.
	 *
	 * Unlike other managers, ParserManager publishes
	 * successive immutable snapshots throughout resolution.
	 * Publishing a new snapshot does not mutate previous ones.
	 */
	private _setResolved(state: ParsedCliContextResult) {
		this._resolved = this._ctx.helpers.core.deepFreeze(state);
	}

	/**
	 * Return the latest immutable parser snapshot.
	 *
	 * The snapshot may represent a partial parsing result
	 * while subsequent phases remain in progress.
	 *
	 * Fails if no snapshot has been published yet.
	 */
	public getResolved(): RuntimeParserFacts {
		if (!this._resolved) {
			this._ctx.events.throw('parserMissingResolved');
		}
		return this._resolved;
	}

	/**
	 * Indicates whether an immutable parser snapshot
	 * is available.
	 *
	 * Does not imply that parsing has completed or that
	 * the mutable draft has been discarded.
	 */
	public isResolved(): boolean {
		return !!this._resolved;
	}

	// -----------------------------------------------------
	// INIT
	// -----------------------------------------------------

	/**
	 * Initialize parser state.
	 *
	 * Steps:
	 * - Emit parserInit event
	 * - Load CLI args from bootstrap
	 * - Reset cursor, stop flag, and result
	 * - Set phase to "globalFlags"
	 *
	 * This method must be called before any parsing phase.
	 * It reinitializes the parser lifecycle from raw bootstrap arguments and is
	 * intentionally reusable across runs, but never mid-lifecycle.
	 */
	public async resolve(): Promise<void> {

		const bootstrap = this._ctx.bootstrap.getResolved();
		const args = bootstrap.script.args;

		this.tokens = [...args];
		this.cursor = 0;
		this.stop = false;


		this.phase = "globalFlags";
	}

	// -----------------------------------------------------
	// GLOBAL FLAGS
	// -----------------------------------------------------

	/**
	 * Parse global CLI flags using the global flag index.
	 *
	 * Groups parsed values by their declared global groups
	 * and stores them in the mutable parser draft.
	 *
	 * Declarative global module entry points terminate
	 * global flag parsing and preserve subsequent tokens
	 * for the next applicable parsing phases.
	 *
	 * Publishes an immutable snapshot of the parsed global
	 * values for consumption by GlobalsManager.
	 *
	 * Phase transition:
	 * - globalFlags → module
	 *
	 * @param flagIndex - Global flag lookup index.
	 */
	public async resolveGlobals(flagIndex: FlagIndex) {

		const neededPhase = 'globalFlags';

		if (this.phase !== neededPhase) {
			this._ctx.events.throw('parserInvalidPhase', {
				values: { neededPhase, currentPhase: this.phase, method: 'resolveGlobals' }
			});
		}

		const moduleIndex = this._ctx.modules.getDict().moduleIndex;

		const parsed = await this._ctx.helpers.parser.parseFlagsPhase(
			this._ctx,
			this.tokens,
			this.cursor,
			flagIndex,
			'optionName',
			(entry) => this._ctx.helpers.modules.isGlobalModule(
				moduleIndex,
				entry.groupName,
				entry.optionName
			)
		);

		this.cursor = parsed.cursor;
		this.stop = parsed.stopParsing;

		const grouped: RuntimeCliContext["globals"] = {};

		for (const optionName in parsed.values) {

			const value = parsed.values[optionName];
			const meta = parsed.meta[optionName];

			if (!meta) continue;

			const { groupName } = meta;

			grouped[groupName] ??= {};
			grouped[groupName][optionName] = value;
		}

		this.getDraft().context.globals = grouped;

		this.phase = "module";

		this._setResolved(this._ctx.helpers.core.deepClone(this.getDraft()));
	}


	/**
	 * Skip module and action parsing and collect
	 * the remaining tokens as positional arguments.
	 *
	 * Used by single-action runtimes.
	 */
	public finalizeArgsPhase() {

		const neededPhase = 'module';

		if (this.phase !== neededPhase) {
			this._ctx.events.throw('parserInvalidPhase', {
				values: {
					neededPhase,
					currentPhase: this.phase,
					method: 'finalizeArgsPhase'
				}
			});
		}

		this.phase = "args";

		this._finalizeArgs();
	}

	// -----------------------------------------------------
	// MODULE / ACTION / ARGS
	// -----------------------------------------------------

	/**
	 * Resolve module, action, flags, and arguments.
	 *
	 * Full parsing flow:
	 * 1. Parse module keyword
	 * 2. Validate module existence
	 * 3. Parse module flags (if allowed)
	 * 4. Resolve action (default or explicit)
	 * 5. Parse action flags
	 * 6. Collect args
	 *
	 * Special behaviors:
	 * - Invalid module → immediate args fallback
	 * - defaultAction modules skip module flags and action parsing
	 * - stop flag terminates parsing early
	 * - The heavy parsing mechanics stay delegated to helpers so this manager
	 *   remains an orchestration layer
	 *
	 * Phase transitions:
	 * - module → moduleFlags → action → actionFlags → args → done
	 *
	 * @param moduleIndex - Module lookup index
	 * @param actionIndex - Action lookup index
	 * @param moduleFlagIndex - Optional resolver of the selected module flags index
	 * @param actionFlagIndex - Optional resolver of the selected action flags index
	 *
	 */
	public async resolveModule(
		moduleIndex: ModuleIndex,
		actionIndex: ActionIndex,
		moduleFlagIndex?: ModuleFlagIndexResolver,
		actionFlagIndex?: ActionFlagIndexResolver,
		forceModule?: string,
	) {

		const neededPhase = 'module';

		if (this.phase !== neededPhase) {
			this._ctx.events.throw('parserInvalidPhase', {
				values: { neededPhase, currentPhase: this.phase, method: 'resolveModule' }
			});
		}

		const draft = this.getDraft();

		// -------------------------------------------------
		// MODULE KEYWORD
		// -------------------------------------------------

		let moduleShape;
		let selectedModule: string | undefined;

		if (forceModule) {

			draft.context.module = forceModule;
			selectedModule = forceModule;
			moduleShape = moduleIndex.byName[forceModule];

		} else {

			// A keyword names a module of the current level only: its
			// canonical path is the parent path followed by the keyword
			// (aliases are indexed the same way). A keyword containing
			// "." is never a module: paths are not typed as one word.
			const keywordExists = (parentPath: string, keyword: string) =>
				!keyword.includes(".")
				&& this._ctx.helpers.modules.moduleExists(
					moduleIndex,
					parentPath === "" ? keyword : `${parentPath}.${keyword}`
				);

			let parentPath = "";

			let keywordResult = await this._ctx.helpers.parser.parseKeywordPhase(
				this._ctx,
				this.tokens,
				this.cursor,
				"MODULE_MISSING",
				(keyword) => keywordExists(parentPath, keyword)
			);

			this.cursor = keywordResult.cursor;
			this.stop = keywordResult.stopParsing;

			// Walk containers down to a leaf: one keyword per level,
			// bounded by the maximum module depth.
			for (let depth = 1; depth <= MODULES_MAX_DEPTH; depth++) {

				const keyword = keywordResult.value;

				if (keyword === undefined) break;

				if (!keywordExists(parentPath, keyword)) {
					// Unknown top-level module: keep the typed keyword (unchanged),
					// unless it is dotted: it could then name a sub-module path
					// and select that module's hook.
					// Unknown sub-module: keep its container, for usage routing.
					if (parentPath === "" && !keyword.includes(".")) draft.context.module = keyword;
					break;
				}

				const resolved = this._ctx.helpers.modules.resolveModuleName(
					moduleIndex,
					parentPath === "" ? keyword : `${parentPath}.${keyword}`
				);

				const shape = moduleIndex.byName[resolved];
				draft.context.module = resolved;

				if (!shape) break;

				if (!("modules" in shape && shape.modules)) {
					selectedModule = resolved;
					moduleShape = shape;
					break;
				}

				// Container: its sub-module keyword must follow directly
				// (no flag between containers).
				parentPath = resolved;

				keywordResult = await this._ctx.helpers.parser.parseKeywordPhase(
					this._ctx,
					this.tokens,
					this.cursor,
					"SUBMODULE_MISSING",
					(subKeyword) => keywordExists(parentPath, subKeyword)
				);

				this.cursor = keywordResult.cursor;
				this.stop = keywordResult.stopParsing;
			}
		}

		if (!moduleShape || selectedModule === undefined) {
			this.phase = "args";
			this._finalizeArgs();
			return;
		}

		// -------------------------------------------------
		// DEFAULT ACTION CHECK
		// -------------------------------------------------

		const hasDefaultAction = "defaultAction" in moduleShape;

		// -------------------------------------------------
		// MODULE FLAGS
		// -------------------------------------------------

		if (!hasDefaultAction && moduleFlagIndex) {

			this.phase = "moduleFlags";

			const moduleFlags = await this._ctx.helpers.parser.parseFlagsPhase(
				this._ctx,
				this.tokens,
				this.cursor,
				moduleFlagIndex(selectedModule),
				'long'
			);

			this.cursor = moduleFlags.cursor;
			this.stop = moduleFlags.stopParsing;

			draft.context.moduleOptions = moduleFlags.values;

			if (this.stop) {
				this.phase = "args";
				this._finalizeArgs();
				return;
			}
		}

		// -------------------------------------------------
		// ACTION KEYWORD
		// -------------------------------------------------

		this.phase = "action";

		if (hasDefaultAction) {

			const defaultAction = Object.keys(
				moduleShape.defaultAction!
			)[0];

			draft.context.action = defaultAction;

		} else {

			const actionResult = await this._ctx.helpers.parser.parseKeywordPhase(
				this._ctx,
				this.tokens,
				this.cursor,
				"ACTION_MISSING",
				(action) =>
					this._ctx.helpers.modules.actionExists(
						actionIndex,
						selectedModule,
						action
					)
			);

			this.cursor = actionResult.cursor;
			this.stop = actionResult.stopParsing;

			if (actionResult.value) {

				const resolved = this._ctx.helpers.modules.resolveActionName(
					actionIndex,
					selectedModule,
					actionResult.value
				);

				draft.context.action = resolved;
			}

			if (this.stop) {
				this.phase = "args";
				this._finalizeArgs();
				return;
			}
		}

		// -------------------------------------------------
		// ACTION FLAGS
		// -------------------------------------------------

		// Only an existing action has flags: after an unknown action the
		// remaining tokens are args, the unknown action event stays alone.
		const selectedAction = draft.context.action;

		if (
			actionFlagIndex
			&& selectedAction !== undefined
			&& this._ctx.helpers.modules.actionExists(actionIndex, selectedModule, selectedAction)
		) {

			this.phase = "actionFlags";

			const actionFlags = await this._ctx.helpers.parser.parseFlagsPhase(
				this._ctx,
				this.tokens,
				this.cursor,
				actionFlagIndex(selectedModule, selectedAction),
				'long'
			);

			this.cursor = actionFlags.cursor;
			this.stop = actionFlags.stopParsing;

			draft.context.actionOptions = actionFlags.values;

			if (this.stop) {
				this.phase = "args";
				this._finalizeArgs();
				return;
			}
		}

		// -------------------------------------------------
		// ARGS
		// -------------------------------------------------

		this.phase = "args";

		this._setResolved(
			this._ctx.helpers.core.deepClone(draft)
		);

		this._finalizeArgs();
	}

	// -----------------------------------------------------
	// ARGS PHASE
	// -----------------------------------------------------

	/**
	 * Finalize argument collection phase.
	 *
	 * Collects remaining tokens as positional arguments.
	 * This is the last procedural parsing step before `finalize()`.
	 *
	 * Phase transition:
	 * - args → done
	 */
	private _finalizeArgs() {

		const argsResult = this._ctx.helpers.parser.collectArgsPhase(
			this.tokens,
			this.cursor
		);

		this.cursor = argsResult.cursor;

		this.getDraft().context.args = argsResult.args;

		this.phase = "done";

		this._setResolved(this._ctx.helpers.core.deepClone(this.getDraft()));
	}

	// -----------------------------------------------------
	// GETTERS
	// -----------------------------------------------------

	/**
	 * Return the parsed CLI context from the latest
	 * immutable parser snapshot.
	 */
	public getContext(): RuntimeParserFacts["context"] {
		return this.getResolved().context;
	}

	/**
	 * Return ignored tokens from the latest immutable
	 * parser snapshot.
	 *
	 * Reserved for future use.
	 */
	public getIgnored(): readonly string[] {
		return this.getResolved().ignored;
	}

	/**
	 * Get current parser phase.
	 *
	 * @returns ParserPhase
	 */
	public getPhase(): ParserPhase {
		return this.phase;
	}

	// -----------------------------------------------------
	// FINALIZE
	// -----------------------------------------------------

	/**
	 * Finalize parsing process.
	 *
	 * Validates that parsing is complete and closes the parser lifecycle.
	 *
	 * At this point:
	 * - the latest resolved snapshot becomes final
	 * - the mutable draft is discarded
	 * - downstream managers must only consume resolved parser state
	 *
	 * Emits:
	 * - `parserInvalidPhase` if parsing is incomplete
	 */
	public finalize(): void {

		const neededPhase = 'done';
		if (this.phase !== neededPhase) {
			this._ctx.events.throw('parserInvalidPhase', {
				values: {
					neededPhase, currentPhase: this.phase, method: 'finalize'
				}
			});
		}

		this._setResolved(this._ctx.helpers.core.deepClone(this.getDraft()));
		this._clearDraft();
	}
}
