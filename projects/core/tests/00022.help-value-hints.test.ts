import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// known_issues/0004: valueHint is free text, rendered verbatim by every help
// view. Core never adds decoration around it, bracketed or not.

createRuntimeTests({
	describe: "Help renders valueHint verbatim",
	cli: {
		globals: { custom: {
			profile: { env: "RC7_PROFILE", default: "dev", cli: { long: "profile", short: "p", aliases: ["prof"], valueHint: "<NAME>" } },
			mode: { env: "RC7_MODE", default: "fast", cli: { long: "mode", valueHint: "MODE" } }
		} },
		modules: { task: { actions: { run: { options: { dir: { long: "dir", short: "d", valueHint: "<DIR>" } } } } } }
	},
	tests: [
		{
			name: "all globals help",
			args: ["help", "-G"],
			expectOutput: ["--profile=<NAME>/-p=<NAME> (--prof=<NAME>)", "--mode=MODE"]
		},
		{
			name: "global option help",
			args: ["help", "-g=--profile"],
			expectOutput: ["Available Flags:\n  --profile=<NAME>/-p=<NAME> (--prof=<NAME>)"]
		},
		{
			name: "action help",
			args: ["help", "task", "run"],
			expectOutput: ["dir:\n    --dir=<DIR>/-d=<DIR>"]
		},
		{
			name: "action flag help",
			args: ["help", "task", "run", "--dir"],
			expectOutput: ["long : --dir=<DIR>\n  short: -d=<DIR>"]
		}
	].map(row => ({
		...row,
		name: "happy prints the declared valueHint as is in " + row.name,
		assert({ output }) {
			expect(output).not.toContain("<<");
			expect(output).not.toContain("<MODE>");
		}
	}))
});
