export enum Language {
	POLISH = 'Polish',
	ENGLISH = 'English',
}

/** What the addresses of each language start with. */
export const LANGUAGE_PATHS: Readonly<Record<Language, string>> = {
	[Language.POLISH]: '',
	[Language.ENGLISH]: '/en',
};
