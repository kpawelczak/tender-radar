/** What the visitor decided about a tender. */
export enum Mark {
	INTERESTING = 'interesting',
	NOT_INTERESTING = 'notInteresting',
}

/** By the tender's ID. A tender without a mark isn't in it. */
export type Marks = ReadonlyMap<string, Mark>;

export const MARK_LABELS: Readonly<Record<Mark, string>> = {
	[Mark.INTERESTING]: $localize`Interesting`,
	[Mark.NOT_INTERESTING]: $localize`Not interesting`,
};

export function readMark(value: unknown): Mark | null {
	return Object.values(Mark).find((mark) => mark === value) ?? null;
}
