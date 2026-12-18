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
		cliDuplicateInstance: {
			name: 'core.cli.duplicate.instance',
			code: 'F00001',
			source: 'CLI.init'
		},
		eventsReservedNamespace: {
			name: 'core.events.reserved.namespace',
			code: 'F00100',
			source: 'Builders.buildEvents'
		},
		eventsInvalidKey: {
			name: 'core.events.invalid.key',
			code: 'F00101',
			source: 'Builders.buildEvents'
		},
		eventsDuplicateKey: {
			name: 'core.events.duplicate.key',
			code: 'F00102',
			source: 'Builders.buildEvents'
		},
		eventsDuplicateName: {
			name: 'core.events.duplicate.name',
			code: 'F00103',
			source: 'Builders.buildEvents'
		},
		channelsDuplicateName: {
			name: 'core.channels.duplicate.name',
			code: 'F00104',
			source: 'Builders.buildChannels'
		},
		channelsInvalidListenerLevel: {
			name: 'core.channels.invalid.listener.level',
			code: 'F00106',
			source: 'ChannelsManager._registerOutputListener'
		},
		eventsFatalTerminalDispatch: {
			name: 'core.events.fatal.terminal.dispatch',
			code: 'F00105',
			source: 'CLI.handleRuntimeError'
		},
		stagesDuplicateFile: {
			name: 'core.stages.duplicate.file',
			code: 'F00300',
			source: 'Builders.buildStages'
		},
		stagesDuplicateProp: {
			name: 'core.stages.duplicate.prop',
			code: 'F00301',
			source: 'Builders.buildStages'
		},
		stagesMissingFile: {
			name: 'core.stages.missing.file',
			code: 'F00302',
			source: 'Builders.buildStages'
		},
		stagesMissingLang: {
			name: 'core.stages.missing.lang',
			code: 'F00303',
			source: 'Builders.buildStages'
		},
		stagesInvalidDefault: {
			name: 'core.stages.invalid.default',
			code: 'F00304',
			source: 'Builders.buildStages'
		},
		i18nDuplicateText: {
			name: 'core.i18n.duplicate.text',
			code: 'F00401',
			source: 'Builders.buildTexts'
		},
		globalsReservedNamespace: {
			name: 'core.globals.reserved.namespace',
			code: 'F00600',
			source: 'Builders.buildGlobals'
		},
		globalsMissingEnv: {
			name: 'core.globals.missing.env',
			code: 'F00601',
			source: 'Builders.buildGlobals'
		},
		globalsInvalidDefault: {
			name: 'core.globals.invalid.default',
			code: 'F00602',
			source: 'Builders.buildGlobals'
		},
		modulesReservedNamespace: {
			name: 'core.modules.reserved.namespace',
			code: 'F00700',
			source: 'Builders.buildModules'
		},
		modulesUnexpectedGlobalEnv: {
			name: 'core.modules.unexpected.global.env',
			code: 'F00701',
			source: 'Builders.buildGlobals'
		},
		modulesMissingGlobalCli: {
			name: 'core.modules.missing.global.cli',
			code: 'F00702',
			source: 'Builders.buildGlobals'
		},
		modulesInvalidName: {
			name: 'core.modules.invalid.name',
			code: 'F00703',
			source: 'Builders.buildModules'
		},
		modulesInvalidContainer: {
			name: 'core.modules.invalid.container',
			code: 'F00704',
			source: 'Builders.buildModules'
		},
		modulesInvalidDepth: {
			name: 'core.modules.invalid.depth',
			code: 'F00705',
			source: 'Builders.buildModules'
		},
		modulesInvalidSubModule: {
			name: 'core.modules.invalid.sub.module',
			code: 'F00706',
			source: 'Builders.buildModules'
		},
		modulesDuplicateName: {
			name: 'core.modules.duplicate.name',
			code: 'F00707',
			source: 'Builders.buildModules'
		},
		unknownError: {
			name: 'core.unknown.error',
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
