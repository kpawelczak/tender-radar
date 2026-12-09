import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { HAS_STARTED } from '@tender-radar/web/core';
import { Mark, Marks, readMark } from './mark.vm';

const STORAGE_KEY = 'marks';

const NO_MARKS: Marks = new Map();

@Injectable({ providedIn: 'root' })
export class MarksRepository {
	private readonly current = signal(readMarks());
	private readonly hasStarted = inject(HAS_STARTED);

	/** Empty until the app has started, because a page rendered ahead has no marks. */
	readonly marks = computed(() => (this.hasStarted() ? this.current() : NO_MARKS));

	constructor() {
		// The browser sends this only to the other tabs.
		inject(DOCUMENT).defaultView?.addEventListener('storage', () => this.current.set(readMarks()));
	}

	/** Removes the mark when the tender already has it. */
	toggle(id: string, mark: Mark): void {
		const marks = new Map(this.current());
		if (marks.get(id) === mark) marks.delete(id);
		else marks.set(id, mark);
		this.current.set(marks);
		localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(marks)));
	}
}

/** Skips what it doesn't know. Without any marks when the storage is blocked or damaged. */
function readMarks(): Marks {
	const marks = new Map<string, Mark>();
	try {
		const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
		for (const [id, value] of Object.entries(saved ?? {})) {
			const mark = readMark(value);
			if (mark) marks.set(id, mark);
		}
	} catch {
		// The page works without the saved marks.
	}
	return marks;
}
