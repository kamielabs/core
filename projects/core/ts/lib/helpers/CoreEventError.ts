// export class CoreEventError extends Error {
// 	public readonly exitCode: number;
//
// 	public constructor(message: string, exitCode = 1) {
// 		super(message);
// 		this.name = "CoreEventError";
// 		this.exitCode = exitCode;
// 	}
// }

export class CoreEventError extends Error {

	public readonly exitCode: number;
	public readonly dispatch: () => Promise<void>;

	public constructor(
		message: string,
		dispatch: () => Promise<void>,
		exitCode = 1
	) {
		super(message);

		this.name = "CoreEventError";
		this.exitCode = exitCode;
		this.dispatch = dispatch;
	}

}
