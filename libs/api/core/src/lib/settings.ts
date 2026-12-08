export type Environment = Readonly<Record<string, string | undefined>>;

export function requiredSetting(environment: Environment, name: string): string {
	const value = environment[name]?.trim();
	if (!value) throw new Error(`The setting ${name} is missing`);
	return value;
}

/** For a setting that counts something, so 0 makes no sense. */
export function requiredCount(environment: Environment, name: string): number {
	const count = Number(requiredSetting(environment, name));
	if (!Number.isInteger(count) || count < 1) {
		throw new Error(`The setting ${name} must be a whole number, 1 or more`);
	}
	return count;
}
