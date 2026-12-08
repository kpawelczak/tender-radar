import { CreateTableCommandInput } from '@aws-sdk/client-dynamodb';
import { TenderListItem } from '@tender-radar/common/interface';

export const LIST_INDEX = 'list';

/** Every tender has this value, so one query finds all that are still on the list. */
export const LIST_KEY = 'TENDER';

/** An object instead of an array, so it doesn't compile when a field is missing. */
const LIST_FIELDS: Record<keyof TenderListItem, true> = {
	id: true,
	publicationNumber: true,
	publishedOn: true,
	link: true,
	title: true,
	buyers: true,
	deadline: true,
	place: true,
	score: true,
};

/** The table that `DynamoTenderStorage` needs. Its index has no long texts, so the list is cheap. */
export function tenderTable(name: string): CreateTableCommandInput {
	return {
		TableName: name,
		BillingMode: 'PAY_PER_REQUEST',
		AttributeDefinitions: [
			{ AttributeName: 'key', AttributeType: 'S' },
			{ AttributeName: 'listKey', AttributeType: 'S' },
			{ AttributeName: 'lastListedOn', AttributeType: 'S' },
		],
		KeySchema: [{ AttributeName: 'key', KeyType: 'HASH' }],
		GlobalSecondaryIndexes: [
			{
				IndexName: LIST_INDEX,
				KeySchema: [
					{ AttributeName: 'listKey', KeyType: 'HASH' },
					{ AttributeName: 'lastListedOn', KeyType: 'RANGE' },
				],
				Projection: { ProjectionType: 'INCLUDE', NonKeyAttributes: Object.keys(LIST_FIELDS) },
			},
		],
	};
}
