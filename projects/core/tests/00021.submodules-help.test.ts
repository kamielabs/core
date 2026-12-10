import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, step 5: help walks module paths one keyword per level
// (`help workspaces exclusions add`), like the command line.

createRuntimeTests({
	describe: "Help for sub-modules",
	cli: {
		modules: {
			workspaces: {
				aliases: ["ws"],
				description: "Manage workspaces",
				modules: {
					exclusions: {
						aliases: ["ex"],
						description: "Manage exclusions",
						options: { force: { long: "force", short: "f", value: true, description: "Force the change" } },
						actions: {
							add: { aliases: ["a"], description: "Add an exclusion", options: { severity: { long: "severity", valueHint: "<S>" } } }
						}
					},
					vcs: {
						description: "Version control",
						modules: {
							git: { aliases: ["g"], description: "Git", defaultAction: { __defaultAction__: { options: { remote: { long: "remote", valueHint: "<R>" } } } } }
						}
					}
				}
			}
		}
	},
	tests: [
		{
			name: "happy lists the sub-modules of a container instead of actions",
			args: ["help", "ws"],
			expectOutput: [
				"Module Help: workspaces",
				"Description: Manage workspaces",
				"Sub-module: ",
				"help workspaces <sub-module>",
				"Sub-modules:\n  exclusions (ex): Manage exclusions\n  vcs [container]: Version control"
			]
		},
		{
			name: "happy shows a second-level container",
			args: ["help", "workspaces", "vcs"],
			expectOutput: ["Module Help: workspaces vcs", "Sub-modules:\n  git (g): Git"]
		},
		{
			name: "happy shows a leaf module by its path, with sub-module descriptions",
			args: ["help", "ws", "ex"],
			expectOutput: [
				"Module Help: workspaces exclusions",
				"Description: Manage exclusions",
				"help workspaces exclusions <action>",
				"Actions:\n  add (a): Add an exclusion"
			]
		},
		{
			name: "happy shows an action of a sub-module",
			args: ["help", "ws", "ex", "add"],
			expectOutput: ["Action Help: add (Module: workspaces exclusions)", "Description: Add an exclusion", "--severity=<S>"]
		},
		{
			name: "happy shows a module flag of a sub-module",
			args: ["help", "ws", "ex", "--force"],
			expectOutput: ["Module Flag Help: force", "Module: workspaces exclusions", "Description: Force the change"]
		},
		{
			name: "happy shows the default action of a third-level module",
			args: ["help", "ws", "vcs", "g"],
			expectOutput: ["Action Help: Default (Module: workspaces vcs git)", "--remote=<R>"]
		},
		{
			name: "happy lists sub-modules under their container in all modules help",
			args: ["help", "-M"],
			expectOutput: ["  workspaces -> Manage workspaces\n    exclusions -> Manage exclusions\n    vcs -> Version control\n      git -> Git"]
		},
		{
			name: "happy renders containers and their sub-modules in full help",
			args: ["help", "--full"],
			expectOutput: ["  workspaces:\n    Description: Manage workspaces\n    Type: Container Module\n    exclusions:\n      Description: Manage exclusions\n      Type: Multi Actions Module\n      add"]
		}
	]
});

createRuntimeTests({
	describe: "Help errors for sub-modules",
	cli: {
		modules: {
			workspaces: { aliases: ["ws"], modules: { exclusions: { actions: { add: {} } } } }
		}
	},
	tests: [
		{
			name: "error reports an unknown sub-module as typed",
			args: ["help", "ws", "nope"],
			expectOutput: ['Invalid Module Name "ws nope"']
		},
		{
			name: "error reports a dotted module path as typed",
			args: ["help", "workspaces.exclusions"],
			expectOutput: ['Invalid Module Name "workspaces.exclusions"']
		},
		{
			name: "error reports a flag on a container",
			args: ["help", "ws", "--force"],
			expectOutput: ['Invalid Module Flag "--force" (Module:workspaces)']
		}
	].map(row => ({ ...row, expectedExitCode: 1 }))
});
