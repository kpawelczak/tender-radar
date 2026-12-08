import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { Environment, requiredSetting, TenderStorage } from '@tender-radar/api/core';
import {
	DynamoTenderStorage,
	FileTenderStorage,
	readStorageKind,
	StorageKind,
} from '@tender-radar/api/storage';

export function openStorage(environment: Environment): TenderStorage {
	switch (readStorageKind(environment)) {
		case StorageKind.FILE:
			return new FileTenderStorage(requiredSetting(environment, 'TENDERS_FILE'));
		case StorageKind.DYNAMODB:
			return new DynamoTenderStorage(
				DynamoDBDocumentClient.from(new DynamoDBClient()),
				requiredSetting(environment, 'TENDERS_TABLE'),
			);
	}
}
