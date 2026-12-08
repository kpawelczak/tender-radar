import { Environment, requiredSetting } from '@tender-radar/api/core';

export interface FetchSettings {
	/** CPV codes. A `*` at the end matches every code that starts the same. */
	categories: string[];
	/** Three letters, such as `POL`. */
	country: string;
	lookBackDays: number;
}

export function readFetchSettings(environment: Environment): FetchSettings {
	return {
		categories: readCategories(environment, 'TED_CATEGORIES'),
		country: requiredSetting(environment, 'TED_COUNTRY'),
		lookBackDays: readDays(environment, 'TED_LOOK_BACK_DAYS'),
	};
}

function readCategories(environment: Environment, name: string): string[] {
	const codes = requiredSetting(environment, name)
		.split(',')
		.map((code) => code.trim());
	const invalid = codes.find((code) => !/^(\d{8}|\d{2,7}\*)$/.test(code));
	if (invalid !== undefined) throw new Error(`The setting ${name} has a wrong code: "${invalid}"`);
	return codes;
}

function readDays(environment: Environment, name: string): number {
	const days = Number(requiredSetting(environment, name));
	if (!Number.isInteger(days) || days < 1) {
		throw new Error(`The setting ${name} must be a whole number of days, 1 or more`);
	}
	return days;
}
