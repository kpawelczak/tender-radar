import { TenderStorage } from '@tender-radar/api/core';
import { TenderDetails, TenderList } from '@tender-radar/common/interface';
import { toPolishTime } from '@tender-radar/common/utils';
import { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

export interface TendersApiDependencies {
	storage: Pick<TenderStorage, 'list' | 'get' | 'fetchedAt'>;
	logger: Pick<Console, 'error'>;
	now: () => Date;
}

export interface ApiRequest {
	requestContext: { http: Pick<APIGatewayProxyEventV2['requestContext']['http'], 'method'> };
	rawPath: APIGatewayProxyEventV2['rawPath'];
}

export type ApiResponse = Required<
	Pick<APIGatewayProxyStructuredResultV2, 'statusCode' | 'headers' | 'body'>
>;

export enum ApiPath {
	LIST = '/api/tenders',
	DETAILS = '/api/tenders/{id}',
}

export enum ApiErrorCode {
	INVALID_ID = 'invalidId',
	NOT_FOUND = 'notFound',
	METHOD_NOT_ALLOWED = 'methodNotAllowed',
	INTERNAL = 'internal',
}

export interface ApiError {
	code: ApiErrorCode;
	message: string;
}

/** How long a response may be reused, so new data shows within 5 minutes. */
const MAX_AGE_SECONDS = 5 * 60;

/** TED's procedure identifiers are UUIDs. */
const TENDER_ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

/** Read-only, for API Gateway's HTTP APIs and Lambda's function URLs. Both send the same events. */
export class TendersApi {
	constructor(private readonly dependencies: TendersApiDependencies) {}

	async handle({ rawPath, requestContext }: ApiRequest): Promise<ApiResponse> {
		const [, id = ''] = rawPath.match(/^\/api\/tenders\/([^/]+)$/) ?? [];
		const endpoints = new Map<string, () => Promise<ApiResponse>>([
			[ApiPath.LIST, () => this.list()],
			[ApiPath.DETAILS, () => this.details(id)],
		]);
		const endpoint = endpoints.get(id ? ApiPath.DETAILS : rawPath);
		if (!endpoint) return failure(404, ApiErrorCode.NOT_FOUND, 'There is nothing here');
		if (requestContext.http.method !== 'GET') {
			const response = failure(405, ApiErrorCode.METHOD_NOT_ALLOWED, 'Only GET is allowed');
			return { ...response, headers: { ...response.headers, allow: 'GET' } };
		}

		try {
			return await endpoint();
		} catch (error) {
			this.dependencies.logger.error(`GET ${rawPath} failed:`, error);
			return failure(500, ApiErrorCode.INTERNAL, 'Something went wrong');
		}
	}

	private async list(): Promise<ApiResponse> {
		const { storage, now } = this.dependencies;
		const [tenders, fetchedAt] = await Promise.all([
			storage.list(toPolishTime(now()).date),
			storage.fetchedAt(),
		]);
		const list: TenderList = { fetchedAt: fetchedAt?.toISOString() ?? null, tenders };
		return success(list);
	}

	private async details(id: string): Promise<ApiResponse> {
		if (!TENDER_ID.test(id)) {
			return failure(400, ApiErrorCode.INVALID_ID, 'The ID of a tender is a UUID');
		}
		const tender = await this.dependencies.storage.get(id);
		if (!tender) return failure(404, ApiErrorCode.NOT_FOUND, 'There is no tender with this ID');

		const { hadScore, ...details } = tender;
		return success<TenderDetails>(details);
	}
}

function success<T extends TenderList | TenderDetails>(content: T): ApiResponse {
	return respond(200, content, `public, max-age=${MAX_AGE_SECONDS}`);
}

function failure(statusCode: number, code: ApiErrorCode, message: string): ApiResponse {
	const error: ApiError = { code, message };
	return respond(statusCode, error, 'no-store');
}

function respond(statusCode: number, content: object, cacheControl: string): ApiResponse {
	return {
		statusCode,
		headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cacheControl },
		body: JSON.stringify(content),
	};
}
