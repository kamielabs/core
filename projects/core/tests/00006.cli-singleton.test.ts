import { describe, it, expect } from "vitest";

import {
	captureOutput,
	loadCLI,
	ProcessExitError
} from "./lib/helpers";

describe("CLI singleton lifecycle", () => {

	it("error rejects duplicate initialization of the same CLI module", async () => {

		const { CLI } = await loadCLI();

		const { getOutput, restore } = captureOutput();

		try {

			expect(() => CLI.init()).not.toThrow();

			expect(() => CLI.init()).toThrow(ProcessExitError);

			expect(getOutput()).toContain("F00001");

			expect(getOutput()).toContain(
				"CORE_CLI_DUPLICATE_INSTANCE"
			);

		} finally {
			restore();
		}
	});

	it("happy allows initialization after reloading the CLI module", async () => {

		const first = await loadCLI();

		expect(() => first.CLI.init()).not.toThrow();

		const second = await loadCLI();

		expect(second.CLI).not.toBe(first.CLI);

		expect(() => second.CLI.init()).not.toThrow();
	});
});
