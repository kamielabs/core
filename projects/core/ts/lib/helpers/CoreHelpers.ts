// NOTE:
// - CoreHelpers is the central helper utility bound to the Core Context
// - Unlike other helpers, it holds a context: it needs the providers (file system)
// - Exposed via ctx.helpers for internal usage across the core

// FIX: (E4, after v0.1) resolvePath in strict mode throws a raw Error on an unknown environment variable (resolvePathEnvVars)
// - Known bug in the Core error contract: it must raise a CoreError or a CoreEventError instead
// - loadEnvFile (stage file) does not catch it; loadJsonFile (i18n) does

import path from "node:path";

import { CoreHelpersContext } from "@contexts";
import {
	CastValueResult,
	JsonValue,
	LoadJsonFileError,
	LoadJsonFileResult,
	OptionDefault,
	PathAliases,
	ResolvePathOptions,
} from "@types";
import { DEFAULT_PATH_ALIASES } from "@data";

/**
 * CoreHelpers
 *
 * Context-bound helper utility class.
 *
 * Responsibilities:
 * - Provide reusable low-level core utilities
 * - Wrap file/runtime operations behind the active context providers
 * - Bridge early-phase and runtime behaviors
 * - Expose utility methods requiring providers or context access
 *
 * Design:
 * - Not static (requires Context access)
 * - Exposed as `ctx.helpers.core.*`
 * - Used internally by core components
 *
 * @template TEvents
 * @template TStages
 * @template TGlobals
 * @template TModules
 * @template TTranslations
 */
export class CoreHelpers {
	private _ctx: CoreHelpersContext;

	private constructor(ctx: CoreHelpersContext) {
		this._ctx = ctx;
	};

	public static create(ctx: CoreHelpersContext): CoreHelpers {
		return new CoreHelpers(ctx);
	}

	/**
	 * Recursively freeze an object graph in place.
	 *
	 * Traverses enumerable own string-keyed properties,
	 * including descendants of previously frozen objects.
	 *
	 * Tracks visited objects to avoid repeated traversal
	 * and circular reference recursion.
	 *
	 * Used to enforce immutable Core runtime and declaration
	 * snapshots. The original object identity is preserved.
	 *
	 * Static readonly contracts remain the responsibility
	 * of the consuming component.
	 *
	 * @param obj - Value to recursively freeze.
	 * @returns The same value after freezing.
	 */
	public deepFreeze<T>(obj: T): T {
		const visited = new WeakSet<object>();

		const freeze = (value: unknown): void => {
			if (value === null || typeof value !== "object") {
				return;
			}

			if (visited.has(value)) return;
			visited.add(value);
			Object.freeze(value);

			const record = value as Record<string, unknown>;
			for (const key of Object.keys(record)) {
				freeze(record[key]);
			}
		};

		freeze(obj);
		return obj;
	}

	/**
	 * Deep-clone a value using the platform structured clone algorithm.
	 *
	 * Used by the core to isolate mutable drafts from resolved/frozen snapshots.
	 *
	 * @param obj - Value to clone
	 * @returns A detached clone of the input value
	 */
	public deepClone<T>(obj: T): T {
		return structuredClone(obj);
	}

	/**
	 * Convert a raw string according to the primitive
	 * domain of its declared default value.
	 *
	 * Input normalization:
	 * - Trim surrounding whitespace.
	 * - Remove surrounding quote characters.
	 *
	 * Conversion rules:
	 * - Boolean defaults accept true, false, 1 and 0 (case-insensitive).
	 * - Numeric defaults accept finite numbers; an empty value is rejected.
	 * - Other defaults produce the normalized string, case preserved.
	 *
	 * Invalid boolean or numeric conversions are reported as failures
	 * instead of falling back to the default value: callers emit an
	 * error event naming the option, the value and its source.
	 *
	 * @param value - Raw environment, stage file or CLI value.
	 * @param defaultValue - Reference value defining the expected type.
	 * @returns Converted value, or the expected type on failure.
	 */
	public castEnvValue(
		value: string,
		defaultValue: OptionDefault
	): CastValueResult {
		const normalized = value
			.trim()
			.replace(/^["']|["']$/g, "");

		const defaultType = typeof defaultValue;

		if (defaultType === "boolean") {
			const lowered = normalized.toLowerCase();

			if (lowered === "true" || lowered === "1") {
				return { ok: true, value: true };
			}

			if (lowered === "false" || lowered === "0") {
				return { ok: true, value: false };
			}

			return { ok: false, expected: "boolean" };
		}

		if (defaultType === "number") {
			const num = Number(normalized);

			return normalized === "" || !Number.isFinite(num)
				? { ok: false, expected: "number" }
				: { ok: true, value: num };
		}

		return { ok: true, value: normalized };
	}


	/**
	 * loadEnvFile
	 *
	 * Loads and parses a .env-like file.
	 *
	 * Behavior:
	 * - Ignores empty lines and comments (#)
	 * - Parses KEY=VALUE pairs
	 * - Does not support advanced dotenv features (intentional)
	 * - Uses the active filesystem provider through the bound context
	 *
	 * @param filePath - Path to env file
	 *
	 * @returns Parsed key/value object
	 */
	public loadEnvFile(
		filePath?: string
	): Record<string, string> {
		let resolvedFilePath = filePath;

		if (resolvedFilePath) {
			resolvedFilePath = this.resolvePath(
				resolvedFilePath,
				{
					env: process.env,
					strict: true,
				},
			);
		}

		if (
			!resolvedFilePath ||
			!this._ctx.providers.fs.fileExist(resolvedFilePath)
		) {
			return {};
		}

		const content = this._ctx.providers.fs.readTextFile(resolvedFilePath);
		const env: Record<string, string> = {};

		for (const rawLine of content.split("\n")) {
			const line = rawLine.trim();

			if (!line || line.startsWith("#")) continue;

			const eqIndex = line.indexOf("=");
			if (eqIndex === -1) continue;

			const key = line.slice(0, eqIndex).trim();
			const value = line.slice(eqIndex + 1).trim();

			if (!key) continue;

			env[key] = value;
		}

		return env;
	}


	/**
	 * Read and parse a JSON object through the active
	 * filesystem provider.
	 *
	 * Resolves the supplied path, reads its textual content,
	 * removes an optional leading byte order mark and parses
	 * the resulting JSON document.
	 *
	 * Returns a discriminated LoadJsonFileResult:
	 *
	 * - FileNotFound: missing, unresolved or nonexistent path.
	 * - ReadFailed: filesystem access or reading failure.
	 * - InvalidJson: invalid JSON syntax or non-object root.
	 *
	 * The loader performs no domain-specific content validation
	 * and does not emit Core events.
	 *
	 * Consuming components own interpretation of the result,
	 * additional validation and diagnostic event emission.
	 *
	 * @param filePath - Optional source file path.
	 * @returns Parsed JSON object or normalized loading error.
	 */
	public loadJsonFile(
		filePath?: string
	): LoadJsonFileResult {
		let resolvedFilePath = filePath;

		if (resolvedFilePath) {
			try {
				resolvedFilePath = this.resolvePath(
					resolvedFilePath,
					{
						env: process.env,
						strict: true
					}
				);
			} catch {
				return {
					ok: false,
					error: LoadJsonFileError.FileNotFound
				};
			}
		}

		if (!resolvedFilePath) {
			return {
				ok: false,
				error: LoadJsonFileError.FileNotFound
			};
		}

		try {
			if (
				!this._ctx.providers.fs.fileExist(
					resolvedFilePath
				)
			) {
				return {
					ok: false,
					error: LoadJsonFileError.FileNotFound
				};
			}
		} catch {
			return {
				ok: false,
				error: LoadJsonFileError.ReadFailed
			};
		}

		let content: string;

		try {
			content =
				this._ctx.providers.fs.readTextFile(
					resolvedFilePath
				);
		} catch {
			return {
				ok: false,
				error: LoadJsonFileError.ReadFailed
			};
		}

		const normalizedContent =
			content.replace(
				/^\uFEFF/,
				""
			);

		let parsed: JsonValue;

		try {
			parsed =
				JSON.parse(
					normalizedContent
				) as JsonValue;
		} catch {
			return {
				ok: false,
				error: LoadJsonFileError.InvalidJson
			};
		}

		if (
			typeof parsed !== "object" ||
			parsed === null ||
			Array.isArray(parsed)
		) {
			return {
				ok: false,
				error: LoadJsonFileError.InvalidJson
			};
		}

		return {
			ok: true,
			data: parsed
		};
	}


	/**
	 * getDisplayStageName
	 *
	 * Returns a user-friendly stage name.
	 *
	 * Rules:
	 * - Non-default stages → returned as-is
	 * - Default stage:
	 *   - If not renamed → "default"
	 *   - If renamed → "custom(default)"
	 *
	 * This is a display helper only: it does not alter the internal runtime
	 * stage key used by the core.
	 *
	 * @param stageName - Internal stage name
	 * @param defaultName - Optional overridden default name
	 *
	 * @returns Display-friendly stage name
	 */
	public getDisplayStageName(
		stageName: string,
		defaultName?: string
	): string {
		if (stageName !== 'default') {
			return stageName;
		}

		if (!defaultName || defaultName === 'default') {
			return 'default';
		}

		return `${defaultName}(default)`;
	}

	public static isValidRuntimeName(
		key: string,
		isBuiltin: boolean
	): string {
		/**
		 * Convert camelCase to SCREAMING_SNAKE_CASE
		 */
		const normalized = key
			.replace(/([a-z0-9])([A-Z])/g, "$1.$2")
			.toLowerCase();

		/**
		 * Builtin expected format:
		 * core.*
		 */
		const expected = isBuiltin
			? `core.${normalized}`
			: normalized;

		return expected;
	}

	public isValidRuntimeName(
		key: string,
		isBuiltin: boolean
	) {
		return CoreHelpers.isValidRuntimeName(key, isBuiltin);
	}

	public expandPathAliases(
		input: string,
		aliases: PathAliases,
	): string {
		let output = input;

		for (const [alias, definition] of Object.entries(aliases)) {
			if (definition.rootOnly) {
				if (
					output === alias ||
					output.startsWith(`${alias}/`) ||
					output.startsWith(`${alias}\\`)
				) {
					output = definition.value + output.slice(alias.length);
				}

				continue;
			}

			output = output.split(alias).join(definition.value);
		}

		return output;
	}

	public resolvePathEnvVars(
		input: string,
		env: Record<string, string | undefined>,
		strict = true,
	): string {
		return input.replace(
			/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g,
			(_match, bracedName, simpleName) => {
				const variableName = bracedName ?? simpleName;
				const variableValue = env[variableName];

				if (variableValue !== undefined) {
					return variableValue;
				}

				if (strict) {
					throw new Error(
						`Unable to resolve environment variable "${variableName}".`,
					);
				}

				return "";
			},
		);
	}

	public resolvePath(
		input: string,
		options: ResolvePathOptions = {},
	): string {
		const aliases = options.aliases ?? DEFAULT_PATH_ALIASES;
		const env = options.env ?? process.env;
		const strict = options.strict ?? true;

		let output = input;

		output = this.expandPathAliases(output, aliases);
		output = this.resolvePathEnvVars(output, env, strict);

		return path.normalize(output);
	}

}
