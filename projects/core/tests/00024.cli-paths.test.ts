import { expect } from "vitest";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Remaining command line paths, pinned as they behave in v0.1.0-rc.7.
// Rows marked with a known issue pin a current defect on purpose: fixing it
// must update the row.

const cli = {
	globals: { custom: { profile: { env: "RC7_PROFILE", default: "base", cli: { long: "profile", valueHint: "<NAME>" } } } },
	modules: {
		task: {
			options: {
				alpha: { long: "alpha", short: "a", value: true },
				beta: { long: "beta", short: "b", value: true }
			},
			actions: { run: { options: { target: { long: "target", short: "t", valueHint: "<T>" } } } }
		}
	}
};

const selected = (profile: string, moduleOptions: object, actionOptions: object) => [[profile, {
	moduleName: "task", moduleOptions, actionName: "run", actionOptions, args: []
}]];

createRuntimeTests({
	describe: "Command line paths accepted",
	cli,
	setup(instance) {
		const seen: unknown[] = [];
		instance.hooks().onModuleAction("task", "run", ({ runtime }) => {
			seen.push([runtime.globals.custom?.profile, runtime.module]);
		});
		return seen;
	},
	tests: [
		{ label: "an empty action flag value as an empty string", args: ["task", "run", "--target="], seen: selected("base", {}, { target: "" }) },
		{ label: "an empty global value as an empty string", args: ["--profile=", "task", "run"], seen: selected("", {}, {}) },
		{ label: "a separator before the module", args: ["--", "task", "run"], seen: selected("base", {}, {}) },
		{ label: "a trailing separator after the action, with no args", args: ["task", "run", "--"], seen: selected("base", {}, {}) },
		{ label: "a short group of module flags", args: ["task", "-ab", "run"], seen: selected("base", { alpha: true, beta: true }, {}) }
	].map(row => ({
		name: "happy accepts " + row.label,
		args: row.args,
		assert({ setup }) { expect(setup).toEqual(row.seen); }
	}))
});

createRuntimeTests({
	describe: "Command line paths rejected",
	cli,
	setup(instance) {
		const state = { calls: 0 };
		instance.hooks().onModuleAction("task", "run", () => { state.calls++; });
		return state;
	},
	tests: [
		{ label: "a global flag after the module", args: ["task", "--profile=dev", "run"], output: ["Unknown Module Flag: --profile", "Help: node forks.js help task"] },
		{ label: "a global flag after the action", args: ["task", "run", "--profile=dev"], output: ["Unknown Action Flag: --profile", "Help: node forks.js help task run"] },
		{ label: "a repeated global flag", args: ["--profile=a", "--profile=b", "task", "run"], output: ["Duplicate flag --profile=b for option profile in globals scope", "See help for global flags."] },
		{ label: "a repeated action flag", args: ["task", "run", "--target=a", "--target=b"], output: ["Duplicate flag --target=b for option target in action scope"] },
		{ label: "an action flag repeated through its short form", args: ["task", "run", "-t=x", "--target=y"], output: ["Duplicate flag --target=y for option target in action scope"] },
		// known_issues/0006 §2: the usage hint keeps a raw {action} placeholder.
		{ label: "a repeated module flag", args: ["task", "-a", "-a", "run"], output: ["Duplicate flag -a for option alpha in module scope", "Help: node forks.js help task {action} -a"] },
		{ label: "a value on a preset module flag", args: ["task", "--alpha=x", "run"], output: ['Flag "--alpha" does not accept a value', "Help: node forks.js help task {action} --alpha"] },
		// known_issues/0006 §1: the separator consumes the action slot, reported as a fatal missing hook.
		{ label: "a separator in place of the action", args: ["task", "--", "run"], output: ["hook for module/action task/ doesn't exist"] }
	].map(row => ({
		name: "error rejects " + row.label,
		args: row.args,
		expectedExitCode: 1,
		expectOutput: row.output,
		assert({ setup }) { expect(setup).toEqual({ calls: 0 }); }
	}))
});
