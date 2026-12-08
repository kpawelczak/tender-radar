export type Environment = Readonly<Record<string, string | undefined>>;

export function requiredSetting(environment: Environment, name: string): string {
	const value = environment[name]?.trim();
	if (!value) throw new Error(`The setting ${name} is missing`);
	return value;
}
