import { expect } from "vitest";
import { CoreEventKind, CoreEventPhase, CoreEventScope, CoreLevel } from "@kamie-oss/core";
import { createRuntimeTests } from "./lib/createRuntimeTest";

// Invariant (rc.6): every builtin event is in scope core. Custom events are
// listed next to them in the registry and keep their declared scope.

createRuntimeTests({
	describe: "Builtin events scope",
	cli: {
		events: {
			rc7Custom: {
				name: "rc7.custom", kind: CoreEventKind.signal, level: CoreLevel.info,
				phase: CoreEventPhase.runtime, scope: CoreEventScope.app
			}
		},
		modules: { task: { actions: { run: {} } } }
	},
	setup(cli) {
		const seen: { builtins: [string, CoreEventScope][]; custom: CoreEventScope | undefined } = { builtins: [], custom: undefined };
		cli.hooks().onModuleAction("task", "run", ({ snapshot }) => {
			for (const [key, event] of Object.entries(snapshot.events.list)) {
				if (key === "rc7Custom") seen.custom = event.scope;
				else seen.builtins.push([key, event.scope]);
			}
		});
		return seen;
	},
	tests: [{
		name: "happy declares every builtin event in scope core",
		args: ["task", "run"],
		assert({ setup }) {
			expect(setup?.builtins.length).toBeGreaterThan(0);
			expect(setup?.builtins.filter(([, scope]) => scope !== CoreEventScope.core)).toEqual([]);
			expect(setup?.custom).toBe(CoreEventScope.app);
		}
	}]
});
