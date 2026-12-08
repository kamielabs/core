import { vi } from "vitest";
import { writeFileSync, rmSync } from "node:fs";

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

export async function withTempEnvFile(
	content: string,
	path: string,
	fn: (path: string) => Promise<void>
) {
	writeFileSync(path, content, { flag: "wx" });

	try {
		await fn(path);
	} finally {
		rmSync(path, {
			force: true
		});
	}
}
