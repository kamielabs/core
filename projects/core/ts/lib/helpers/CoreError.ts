import {
	CoreErrorCode,
	CoreErrorName,
	CoreErrorsShape
} from "@types";

/**
 * Specialized structural error used by the Core.
 *
 * Current responsibilities:
 * - Core construction and builder validation failures.
 * - Early failures before event-based reporting is available.
 * - Selected runtime failure scenarios requiring direct
 *   error reporting outside the event dispatch pipeline.
 *
 * Provides normalized error metadata and a synchronous
 * terminal reporting mechanism.
 *
 * The error registry and reporting policy remain subject
 * to future Core error handling consolidation.
 */
export class CoreError extends Error {

	private static _coreErrors = {
		instanceDuplicated: {
			name: 'CORE_CLI_DUPLICATE_INSTANCE',
			code: 'F00001',
			source: 'CLI.init'
		},
		eventNamespace: {
			name: 'CORE_EVENTS_RESERVED_NAMESPACE',
			code: 'F00100',
			source: 'Builders.buildEvents'
		},
		eventInvalidKey: {
			name: 'CORE_EVENTS_INVALID_KEY',
			code: 'F00101',
			source: 'Builders.buildEvents'
		},
		eventDuplicatedKey: {
			name: 'CORE_EVENTS_DUPLICATE_KEY',
			code: 'F00102',
			source: 'Builders.buildEvents'
		},
		eventDuplicatedName: {
			name: 'CORE_EVENTS_DUPLICATE_NAME',
			code: 'F00103',
			source: 'Builders.buildEvents'
		},
		channelDuplicateName: {
			name: 'CORE_CHANNELS_DUPLICATE_NAME',
			code: 'F00104',
			source: 'Builders.buildChannels'
		},
		channelInvalidListenerLevel: {
			name: 'CORE_CHANNELS_INVALID_LISTENER_LEVEL',
			code: 'F00106',
			source: 'ChannelsManager.registerOutputListener'
		},
		terminalEventDispatchFailed: {
			name: 'CORE_EVENTS_TERMINAL_DISPATCH_FAILED',
			code: 'F00105',
			source: 'CLI.handleCoreError'
		},
		stageFileDuplicated: {
			name: 'CORE_STAGE_FILE_DUPLICATE',
			code: 'F00300',
			source: 'Builders.buildStages'
		},
		stagePropDuplicated: {
			name: 'CORE_STAGE_PROP_DUPLICATE',
			code: 'F00301',
			source: 'Builders.buildStages'
		},
		stageFileMissing: {
			name: 'CORE_STAGE_FILE_MISSING',
			code: 'F00302',
			source: 'Builders.buildStages'
		},
		stageLangMissing: {
			name: 'CORE_STAGE_LANG_MISSING',
			code: 'F00303',
			source: 'Builders.buildStages'
		},
		stageInvalidDefault: {
			name: 'CORE_STAGE_INVALID_DEFAULT',
			code: 'F00304',
			source: 'Builders.buildStages'
		},
		i18nNameSpace: {
			name: 'CORE_I18N_RESERVED_NAMESPACE',
			code: 'F00400',
			source: 'Builders.buildTranslations'
		},
		i18nMessageDuplicated: {
			name: 'CORE_I18N_DUPLICATE_MESSAGE',
			code: 'F00401',
			source: 'Builders.buildTranslations'
		},
		i18nInvalidKey: {
			name: 'CORE_I18N_INVALID_KEY',
			code: 'F00402',
			source: 'Builders.buildTranslations'
		},
		globalsNamespace: {
			name: 'CORE_GLOBALS_RESERVED_NAMESPACE',
			code: 'F00500',
			source: 'Builders.buildEvents'
		},
		globalsMissingEnv: {
			name: 'CORE_GLOBALS_MISSING_ENV',
			code: 'F00501',
			source: 'Builders.buildGlobals'
		},
		globalsInvalidDefault: {
			name: 'CORE_GLOBALS_INVALID_DEFAULT',
			code: 'F00502',
			source: 'Builders.buildGlobals'
		},
		modulesNamespace: {
			name: 'CORE_MODULES_RESERVED_NAMESPACE',
			code: 'F00700',
			source: 'Builders.buildEvents'
		},
		moduleGlobalEnvForbidden: {
			name: 'CORE_MODULES_GLOBAL_ENV_FORBIDDEN',
			code: 'F00701',
			source: 'Builders.buildGlobals'
		},
		moduleGlobalMissingCli: {
			name: 'CORE_MODULES_GLOBAL_MISSING_CLI',
			code: 'F00702',
			source: 'Builders.buildGlobals'
		},
		modulesInvalidName: {
			name: 'CORE_MODULES_INVALID_NAME',
			code: 'F00703',
			source: 'Builders.buildModules'
		},
		modulesInvalidContainer: {
			name: 'CORE_MODULES_INVALID_CONTAINER',
			code: 'F00704',
			source: 'Builders.buildModules'
		},
		modulesMaxDepth: {
			name: 'CORE_MODULES_MAX_DEPTH',
			code: 'F00705',
			source: 'Builders.buildModules'
		},
		modulesInvalidSubModule: {
			name: 'CORE_MODULES_INVALID_SUBMODULE',
			code: 'F00706',
			source: 'Builders.buildModules'
		},
		modulesDuplicateName: {
			name: 'CORE_MODULES_DUPLICATE_NAME',
			code: 'F00707',
			source: 'Builders.buildModules'
		},
		unknownError: {
			name: 'CORE_UNKNOWN_ERROR',
			code: 'F99999',
			source: 'unknown'
		}
	} satisfies CoreErrorsShape;

	public readonly nameCode: CoreErrorName;
	public readonly code: CoreErrorCode;
	public readonly source: string;

	/**
	 * Create a normalized early-phase core error instance.
	 *
	 * Unknown keys fall back to `unknownError` so callers always receive a
	 * consistent error shape.
	 *
	 * @param key - Internal CoreError registry key
	 * @param desc - Optional human-readable override
	 */
	constructor(
		public readonly key: keyof typeof CoreError._coreErrors,
		public readonly desc?: string
	) {
		// fallback sécurisé vers unknownError
		const error = CoreError._coreErrors[key] ?? CoreError._coreErrors.unknownError;

		const message = desc ?? error.name;

		super(message);

		this.name = 'CoreError';
		this.nameCode = error.name;
		this.code = error.code;
		this.source = error.source;
	}

	/**
	 * panic
	 *
	 * Fatal error handler used by the root `try/catch` normalization path when
	 * the system cannot recover or when raw thrown errors must be rendered
	 * cleanly instead of exposing noisy Node.js stack traces.
	 *
	 * @param key - CoreError key
	 * @param desc - Optional override message
	 */
	public static panic(
		key: keyof typeof CoreError._coreErrors,
		desc?: string
	): never {

		const error = CoreError._coreErrors[key];

		if (!error) {
			console.error(`[CORE: UNKNOWN] Unknown CoreError key: ${String(key)}`);
			process.stderr.write("");
			// return process.stderr.write("") as never;
		} else {

			const message = desc ?? error.name;

			console.error(
				`[CORE: ${error.code}] ${error.name}\n`,
				`Source: ${error.source}\n`,
				`Error: ${message}`,
			);

			// return process.stderr.write("") as never;
			process.stderr.write("");

		}
		process.exit(1);
	}
}
