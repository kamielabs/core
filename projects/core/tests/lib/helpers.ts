import { vi } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export class ProcessExitError extends Error {
	constructor(public readonly code: number) {
		super(`process.exit(${code})`);
	}
}

export async function loadCLI() {
	vi.resetModules();
	return await import("@kamie-oss/core");
}

export async function withArgsAndEnv(
	args: string[] | undefined,
	envs: Record<string, string> | undefined,
	fn: () => Promise<void>
): Promise<void> {
	const originalArgv = [...process.argv];
	const originalEnv = { ...process.env };

	try {
		// argv
		if (args) {
			// The rendered usage fixtures include the script basename.
			process.argv = [process.execPath, "forks.js", ...args];
		}

		// env
		if (envs) {
			for (const [key, value] of Object.entries(envs)) {
				process.env[key] = value;
			}
		}

		await fn();
	} finally {
		// restore argv
		process.argv = originalArgv;

		// restore env
		process.env = originalEnv;
	}
}

export type ConsoleCall = {
	method: "debug" | "info" | "log" | "warn" | "error";
	content: string;
};

export function captureOutput() {
	const calls: ConsoleCall[] = [];
	const methods = ["debug", "info", "log", "warn", "error"] as const;
	const spies = methods.map(method => vi.spyOn(console, method)
		.mockImplementation((...args: unknown[]) => {
			calls.push({ method, content: args.join(" ") });
		}));

	const exitSpy = vi.spyOn(process, "exit").mockImplementation(code => {
		throw new ProcessExitError(Number(code ?? 0));
	});

	return {
		getOutput: () => calls.map(call => call.content + "\n").join(""),
		calls,
		restore() {
			exitSpy.mockRestore();
			for (const spy of spies) spy.mockRestore();
		}
	};
}

/**
 * Run `fn` from a fresh temporary directory holding the env file.
 *
 * The file keeps its declared relative `path` (stage declarations and
 * expected outputs use it), but lives in a unique directory per call, so
 * test files running in parallel never share or leave a file behind.
 */
export async function withTempEnvFile(
	content: string,
	path: string,
	fn: (path: string) => Promise<void>
) {
	const originalCwd = process.cwd();
	const dir = mkdtempSync(join(tmpdir(), "core-test-env-"));
	writeFileSync(join(dir, path), content, { flag: "wx" });

	try {
		process.chdir(dir);
		await fn(path);
	} finally {
		process.chdir(originalCwd);
		rmSync(dir, {
			recursive: true,
			force: true
		});
	}
}
