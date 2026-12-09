import { TestBed } from '@angular/core/testing';
import { Mark } from './mark.vm';
import { MarksRepository } from './marks.repository';

describe('MarksRepository', () => {
	beforeEach(() => localStorage.clear());

	afterEach(() => vi.restoreAllMocks());

	it('restores the marks from the last visit', () => {
		// Visitors already have this key and these values, so a rename must fail here.
		localStorage.setItem('marks', '{"a":"interesting","b":"notInteresting"}');

		const repository = TestBed.inject(MarksRepository);

		expect([...repository.marks()]).toEqual([
			['a', Mark.INTERESTING],
			['b', Mark.NOT_INTERESTING],
		]);
	});

	it('skips an unknown mark and keeps the others', () => {
		localStorage.setItem('marks', '{"a":"maybe","b":null,"c":"interesting"}');

		const repository = TestBed.inject(MarksRepository);

		expect([...repository.marks()]).toEqual([['c', Mark.INTERESTING]]);
	});

	it.each(['{oops', '', 'null', '7', '"interesting"'])(
		'starts without marks when the saved value is %j',
		(saved) => {
			localStorage.setItem('marks', saved);

			const repository = TestBed.inject(MarksRepository);

			expect([...repository.marks()]).toEqual([]);
		},
	);

	it('starts without marks when the browser blocks the storage', () => {
		localStorage.setItem('marks', '{"a":"interesting"}');
		vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
			throw new DOMException('Access is denied', 'SecurityError');
		});

		const repository = TestBed.inject(MarksRepository);

		expect([...repository.marks()]).toEqual([]);
	});

	it('takes over the marks that another tab saved', () => {
		localStorage.setItem('marks', '{"a":"interesting"}');
		const repository = TestBed.inject(MarksRepository);
		expect([...repository.marks()]).toEqual([['a', Mark.INTERESTING]]);

		localStorage.setItem('marks', '{"b":"notInteresting"}');
		window.dispatchEvent(new StorageEvent('storage', { key: 'marks' }));

		expect([...repository.marks()]).toEqual([['b', Mark.NOT_INTERESTING]]);
	});
});
