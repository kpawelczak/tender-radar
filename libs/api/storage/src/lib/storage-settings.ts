import { Environment, requiredSetting } from '@tender-radar/api/core';

export enum StorageKind {
	FILE = 'file',
	DYNAMODB = 'dynamodb',
}

export function readStorageKind(environment: Environment): StorageKind {
	const value = requiredSetting(environment, 'TENDER_STORAGE');
	const kinds = Object.values(StorageKind);
	const kind = kinds.find((known) => known === value);
	if (!kind) throw new Error(`The setting TENDER_STORAGE must be one of: ${kinds.join(', ')}`);
	return kind;
}
