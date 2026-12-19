import { createRuntimeTests } from "./lib/createRuntimeTest";

// Remaining help routes, pinned as they render in v0.1.0-rc.7.

createRuntimeTests({
	describe: "Help routes for builtin and custom modules",
	cli: {
		globals: { custom: { profile: { env: "RC7_PROFILE", default: "base", cli: { long: "profile", valueHint: "<NAME>" } } } },
		modules: {
			task: {
				description: "Task module",
				options: { alpha: { long: "alpha", short: "a", value: true, description: "Alpha mode" } },
				actions: { run: { description: "Run it", options: { target: { long: "target", short: "t", valueHint: "<T>", description: "Target" } } } }
			}
		}
	},
	tests: [
		{
			name: "happy shows the builtin version module help",
			args: ["help", "version"],
			// known_issues/0006 §3: the Details line offers flag help although version has no flag.
			expectOutput: ["Action Help: Default (Module: version)\nDescription: Show Version", "Flag: node forks.js help version <-f/--flag/--alias>"]
		},
		...[["--alpha"], ["-a"]].map(([flag]) => ({
			name: `happy shows a top-level module flag help through ${flag}`,
			args: ["help", "task", flag!],
			expectOutput: ["Module Flag Help: alpha\nModule: task\nDescription: Alpha mode", "long : --alpha\n  short: -a"]
		})),
		{
			name: "happy shows a custom action flag help through its short form",
			args: ["help", "task", "run", "-t"],
			expectOutput: ["Action Flag Help: target\nAction: run (Module:task)\nDescription: Target", "long : --target=<T>\n  short: -t=<T>"]
		},
		{
			name: "happy shows module help through the --help selector",
			args: ["--help", "task"],
			expectOutput: ["Module Help: task\nDescription: Task module", "Flags:\n  alpha:\n    --alpha/-a", "Actions:\n  run: Run it"]
		},
		{
			name: "happy shows a builtin global option help",
			args: ["help", "-g=--version"],
			expectOutput: ["Global Option Help: version\nGroup: core", "--version/-v: Show version global flag"]
		},
		{
			name: "happy shows a custom global option help through the long selector and its env var",
			args: ["help", "--global=RC7_PROFILE"],
			expectOutput: ["Global Option Help: profile\nGroup: custom\nEnv Var: RC7_PROFILE", "Available Flags:\n  --profile=<NAME>"]
		},
		{
			name: "happy shows a stage env help through the long selector",
			args: ["help", "--stage-env=NODE_CLI_LANG"],
			expectOutput: ["Stage Env Help:\n  lang: define language to use", "Env: NODE_CLI_LANG\nDefault: 'en'"]
		},
		{
			name: "error rejects combined help selectors",
			args: ["help", "-M", "-G"],
			expectedExitCode: 1,
			expectOutput: ["Help Error: help flags cannot be combined"]
		},
		{
			name: "error rejects an unknown flag on the builtin version module",
			args: ["help", "version", "-x"],
			expectedExitCode: 1,
			// known_issues/0006 §3: the default action has no name in the error context.
			expectOutput: ['Help Error: Invalid Action Flag "-x" (Module/Action:version)', "List Action Flags -> $ node forks.js help version"]
		}
	]
});
