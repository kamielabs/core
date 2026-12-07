export function renderFlagInline(
	flag: {
		long: string;
		short?: string;
		aliases?: readonly string[];
		valueHint?: string;
	},
	padding: number,
	description: string | undefined
): string {

	const indent = " ".repeat(padding);

	let output = `${indent}--${flag.long}`;

	if (flag.valueHint) {
		output += `=<${flag.valueHint}>`;
	}

	if (flag.short) {
		output += `/-${flag.short}`;

		if (flag.valueHint) {
			output += `=<${flag.valueHint}>`;
		}
	}

	if (flag.aliases?.length) {

		output += " (";

		for (const alias of flag.aliases) {

			if (flag.aliases.indexOf(alias) !== 0) {
				output += "/";
			}

			output += alias.length === 1
				? `-${alias}`
				: `--${alias}`;

			if (flag.valueHint) {
				output += `=<${flag.valueHint}>`;
			}
		}

		output += ")";
	}

	if (description) {
		output += `: ${description}`;
	}

	return output;
}
