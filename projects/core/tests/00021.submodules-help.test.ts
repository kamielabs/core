import { createRuntimeTests } from "./lib/createRuntimeTest";

// Sub-modules, step 5: help walks module paths one keyword per level
// (`help library books add`), like the command line.

createRuntimeTests({
	describe: "Help for sub-modules",
	cli: {
		modules: {
			library: {
				aliases: ["lib"],
				description: "Manage library",
				modules: {
					books: {
						aliases: ["bk"],
						description: "Manage books",
						options: { force: { long: "force", short: "f", value: true, description: "Force the change" } },
						actions: {
							add: { aliases: ["a"], description: "Add a book", options: { shelf: { long: "shelf", valueHint: "<S>" } } }
						}
					},
					media: {
						description: "Media files",
						modules: {
							audio: { aliases: ["au"], description: "Audio", defaultAction: { __defaultAction__: { options: { format: { long: "format", valueHint: "<F>" } } } } }
						}
					}
				}
			}
		}
	},
	tests: [
		{
			name: "happy lists the sub-modules of a container instead of actions",
			args: ["help", "lib"],
			expectOutput: [
				"Module Help: library",
				"Description: Manage library",
				"Sub-module: ",
				"help library <sub-module>",
				"Sub-modules:\n  books (bk): Manage books\n  media [container]: Media files"
			]
		},
		{
			name: "happy shows a second-level container",
			args: ["help", "library", "media"],
			expectOutput: ["Module Help: library media", "Sub-modules:\n  audio (au): Audio"]
		},
		{
			name: "happy shows a leaf module by its path, with sub-module descriptions",
			args: ["help", "lib", "bk"],
			expectOutput: [
				"Module Help: library books",
				"Description: Manage books",
				"help library books <action>",
				"Actions:\n  add (a): Add a book"
			]
		},
		{
			name: "happy shows an action of a sub-module",
			args: ["help", "lib", "bk", "add"],
			expectOutput: ["Action Help: add (Module: library books)", "Description: Add a book", "--shelf=<S>"]
		},
		{
			name: "happy shows a module flag of a sub-module",
			args: ["help", "lib", "bk", "--force"],
			expectOutput: ["Module Flag Help: force", "Module: library books", "Description: Force the change"]
		},
		{
			name: "happy shows the default action of a third-level module",
			args: ["help", "lib", "media", "au"],
			expectOutput: ["Action Help: Default (Module: library media audio)", "--format=<F>"]
		},
		{
			name: "happy lists sub-modules under their container in all modules help",
			args: ["help", "-M"],
			expectOutput: ["  library -> Manage library\n    books -> Manage books\n    media -> Media files\n      audio -> Audio"]
		},
		{
			name: "happy renders containers and their sub-modules in full help",
			args: ["help", "--full"],
			expectOutput: ["  library:\n    Description: Manage library\n    Type: Container Module\n    books:\n      Description: Manage books\n      Type: Multi Actions Module\n      add"]
		}
	]
});

createRuntimeTests({
	describe: "Help errors for sub-modules",
	cli: {
		modules: {
			library: { aliases: ["lib"], modules: { books: { actions: { add: {} } } } }
		}
	},
	tests: [
		{
			name: "error reports an unknown sub-module as typed",
			args: ["help", "lib", "nope"],
			expectOutput: ['Invalid Module Name "lib nope"']
		},
		{
			name: "error reports a dotted module path as typed",
			args: ["help", "library.books"],
			expectOutput: ['Invalid Module Name "library.books"']
		},
		{
			name: "error reports a flag on a container",
			args: ["help", "lib", "--force"],
			expectOutput: ['Invalid Module Flag "--force" (Module:library)']
		}
	].map(row => ({ ...row, expectedExitCode: 1 }))
});
