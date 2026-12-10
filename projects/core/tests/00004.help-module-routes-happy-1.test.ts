import { outputs } from "./lib/outputs";
import { createRuntimeTests } from "./lib/createRuntimeTest";

createRuntimeTests({
	describe: "Help Module Routes Happy Validation 1",
	tests: [
		{
			name: "happy shows normal help",
			args: ["--help"],
			expectOutput: [outputs.normalHelp]
		}, {
			name: "happy shows full help",
			args: ["--help", "-F"],
			expectOutput: [outputs.fullHelp]
		}, {
			name: "happy shows all stage options help",
			args: ["--help", "-S"],
			expectOutput: [outputs.allStageOptionsHelp]
		}, {
			name: "happy shows all global options help",
			args: ["--help", "-G"],
			expectOutput: [outputs.allGlobalOptionsHelp]
		}, {
			name: "happy shows all modules help",
			args: ["--help", "-M"],
			expectOutput: [outputs.allModulesHelp]
		}, {
			name: "happy shows stage option details",
			args: ["--help", "-s=NODE_CLI_LANG"],
			expectOutput: [outputs.stageOptionHelp]
		}, {
			name: "happy shows global option details (flag)",
			args: ["--help", "-g=--help"],
			expectOutput: [outputs.globalFlagHelp]
		}, {
			name: "happy shows module default action help",
			args: ["--help", "help"],
			expectOutput: [outputs.moduleDefaultActionHelp]
		}, {
			name: "happy shows module default action flag help",
			args: ["--help", "help", "-f"],
			expectOutput: [outputs.moduleDefaultActionFlagHelp]
		}
	]
});

createRuntimeTests({
	describe: "Help Module Routes Happy Validation 2",
	cli: {
		modules: {
			test: {
				description: "Test Module for VITESTS",
				options: {
					full: {
						long: "full",
						short: "f",
						value: "full"
					}
				},
				actions: {
					test1: {
						description: "First Test Action for VITESTS"
					},
					test2: {
						description: "Second Test Action for VITESTS"
					}
				}
			}
		}
	},
	tests: [
		{
			name: "happy shows help for module 'test'",
			args: ["--help", "test"],
			expectOutput: [outputs.moduleHelp]
		}, {
			name: "happy shows help for action test1 of module 'test'",
			args: ["--help", "test", "test1"],
			expectOutput: [outputs.moduleActionHelp]
		}
	]
})


createRuntimeTests({
	describe: "Builtin Help entry points",
	tests: ["help", "-h"].map(entry => ({
		name: `happy resolves ${entry} to normal Help`,
		args: [entry],
		expectOutput: [outputs.normalHelp]
	}))
});

createRuntimeTests({
	describe: "Help global option lookup by environment variable",
	cli: {
		globals: { custom: { profile: {
			env: "RC5_PROFILE", default: "dev", description: "Active profile",
			cli: { long: "profile", valueHint: "<NAME>", description: "Select profile" }
		} } }
	},
	tests: [{
		name: "happy shows global option details (env_var)",
		args: ["--help", "-g=RC5_PROFILE"],
		expectOutput: ["Global Option Help: profile\nGroup: custom\nEnv Var: RC5_PROFILE"]
	}]
});
