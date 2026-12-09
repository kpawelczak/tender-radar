import { readStorageKind, StorageKind } from './storage-settings';

describe('readStorageKind', () => {
	// The values are in the settings of every deployment, so a rename must fail here.
	it.each([
		{ value: 'file', kind: StorageKind.FILE },
		{ value: 'dynamodb', kind: StorageKind.DYNAMODB },
	])('reads "$value"', ({ value, kind }) => {
		expect(readStorageKind({ TENDER_STORAGE: value })).toBe(kind);
	});

	it('names the setting when it is missing', () => {
		expect(() => readStorageKind({})).toThrow('The setting TENDER_STORAGE is missing');
	});

	it('names the allowed values when the value is unknown', () => {
		expect(() => readStorageKind({ TENDER_STORAGE: 'postgres' })).toThrow(
			'The setting TENDER_STORAGE must be one of: file, dynamodb',
		);
	});
});
