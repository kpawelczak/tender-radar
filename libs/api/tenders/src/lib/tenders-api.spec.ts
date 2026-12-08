import { TenderListItem } from '@tender-radar/common/interface';
import { tender, tenderScore } from '@tender-radar/common/interface/testing';
import { Ajv2020 } from 'ajv/dist/2020';
import openapi from '../../openapi.json';
import {
	ApiErrorCode,
	ApiPath,
	ApiResponse,
	TendersApi,
	TendersApiDependencies,
} from './tenders-api';

type Storage = TendersApiDependencies['storage'];

const ID = '73ed5f03-0bf5-4a4b-b636-344227ae4b35';

function listItem(): TenderListItem {
	const { description, categories, lots, ...item } = tender({ id: ID });
	const { requirements, ...score } = tenderScore();
	return { ...item, score };
}

function fakeStorage(changes: Partial<Storage> = {}): Storage {
	return {
		list: async () => [listItem()],
		get: async (id) => (id === ID ? tender({ id, score: tenderScore() }) : null),
		fetchedAt: async () => new Date('2026-12-08T10:00:00Z'),
		...changes,
	};
}

function brokenStorage(): Storage {
	const fail = () => Promise.reject(new Error('The table tenders-live is gone'));
	return { list: fail, get: fail, fetchedAt: fail };
}

function request(
	path: string,
	{
		storage = fakeStorage(),
		method = 'GET',
		logger = { error: vi.fn() },
		now = '2026-12-08T10:00:00Z',
	} = {},
): Promise<ApiResponse> {
	const api = new TendersApi({ storage, logger, now: () => new Date(now) });
	return api.handle({ rawPath: path, requestContext: { http: { method } } });
}

describe('TendersApi', () => {
	it('lists the tenders with the time of the last fetch', async () => {
		const response = await request('/api/tenders');

		expect(response.statusCode).toBe(200);
		expect(JSON.parse(response.body)).toEqual({
			fetchedAt: '2026-12-08T10:00:00.000Z',
			tenders: [listItem()],
		});
	});

	it('has an empty list before the first fetch', async () => {
		const storage = fakeStorage({ list: async () => [], fetchedAt: async () => null });

		const response = await request('/api/tenders', { storage });

		expect(response.statusCode).toBe(200);
		expect(JSON.parse(response.body)).toEqual({ fetchedAt: null, tenders: [] });
	});

	it('asks for the list of the day it is in Poland', async () => {
		const list = vi.fn<Storage['list']>(async () => []);

		await request('/api/tenders', { storage: fakeStorage({ list }), now: '2026-12-08T23:30:00Z' });

		expect(list).toHaveBeenCalledExactlyOnceWith('2026-12-09');
	});

	it('gives one tender with its long texts and requirements', async () => {
		const response = await request(`/api/tenders/${ID}`);

		expect(response.statusCode).toBe(200);
		expect(JSON.parse(response.body)).toEqual(tender({ id: ID, score: tenderScore() }));
	});

	it('keeps to itself that a tender had a score before', async () => {
		const storage = fakeStorage({ get: async (id) => tender({ id, hadScore: true }) });

		const response = await request(`/api/tenders/${ID}`, { storage });

		expect(JSON.parse(response.body)).toEqual(tender({ id: ID }));
	});

	it.each(['/api/tenders', `/api/tenders/${ID}`])(
		'lets %s be reused for 5 minutes',
		async (path) => {
			const response = await request(path);

			expect(response.headers['cache-control']).toBe('public, max-age=300');
		},
	);

	it.each([
		{
			problem: 'an ID that is not a UUID',
			path: '/api/tenders/LAST_FETCH',
			status: 400,
			code: ApiErrorCode.INVALID_ID,
		},
		{
			problem: 'an unknown tender',
			path: '/api/tenders/00000000-0000-4000-8000-000000000000',
			status: 404,
			code: ApiErrorCode.NOT_FOUND,
		},
		{
			problem: 'an unknown path',
			path: '/api/score-tenders',
			status: 404,
			code: ApiErrorCode.NOT_FOUND,
		},
		{
			problem: 'a path below a tender',
			path: `/api/tenders/${ID}/score`,
			status: 404,
			code: ApiErrorCode.NOT_FOUND,
		},
	])('answers $problem with $status and "$code"', async ({ path, status, code }) => {
		const response = await request(path);

		expect(response.statusCode).toBe(status);
		expect(JSON.parse(response.body)).toEqual({ code, message: expect.any(String) });
		expect(response.headers['cache-control']).toBe('no-store');
	});

	it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('does not allow %s', async (method) => {
		const response = await request('/api/tenders', { method });

		expect(response.statusCode).toBe(405);
		expect(response.headers['allow']).toBe('GET');
	});

	it('logs why a request failed, without telling the visitor', async () => {
		const logger = { error: vi.fn() };

		const response = await request('/api/tenders', { storage: brokenStorage(), logger });

		expect(response.statusCode).toBe(500);
		expect(response.body).not.toContain('tenders-live');
		expect(logger.error).toHaveBeenCalledExactlyOnceWith(
			'GET /api/tenders failed:',
			new Error('The table tenders-live is gone'),
		);
	});
});

describe('openapi.json', () => {
	const ajv = new Ajv2020({ strict: false, validateFormats: false }).addSchema(openapi, 'openapi');

	/** Follows a reference to a shared response, which has the same form as one in its place. */
	function schemaPath(path: ApiPath, status: number): string {
		const responses: Record<string, object> = openapi.paths[path].get.responses;
		const response = responses[status];
		if (!response) throw new Error(`${path} has no response ${status} in openapi.json`);
		const pointer =
			'$ref' in response
				? String(response.$ref)
				: `#/paths/${path.replaceAll('/', '~1')}/get/responses/${status}`;
		return `openapi${encodeURI(pointer)}/content/application~1json/schema`;
	}

	it('has every path of the API and no other', () => {
		expect(Object.keys(openapi.paths)).toEqual(Object.values(ApiPath));
	});

	it('has every error code of the API and no other', () => {
		expect(openapi.components.schemas.Error.properties.code.enum).toEqual(
			Object.values(ApiErrorCode),
		);
	});

	it.each([
		{ path: ApiPath.LIST, status: 200, answer: () => request('/api/tenders') },
		{ path: ApiPath.LIST, status: 405, answer: () => request('/api/tenders', { method: 'POST' }) },
		{
			path: ApiPath.LIST,
			status: 500,
			answer: () => request('/api/tenders', { storage: brokenStorage() }),
		},
		{ path: ApiPath.DETAILS, status: 200, answer: () => request(`/api/tenders/${ID}`) },
		{ path: ApiPath.DETAILS, status: 400, answer: () => request('/api/tenders/1') },
		{
			path: ApiPath.DETAILS,
			status: 404,
			answer: () => request('/api/tenders/00000000-0000-4000-8000-000000000000'),
		},
		{
			path: ApiPath.DETAILS,
			status: 405,
			answer: () => request(`/api/tenders/${ID}`, { method: 'POST' }),
		},
		{
			path: ApiPath.DETAILS,
			status: 500,
			answer: () => request(`/api/tenders/${ID}`, { storage: brokenStorage() }),
		},
	])('describes what $path answers with $status', async ({ path, status, answer }) => {
		const validate = ajv.compile({ $ref: schemaPath(path, status) });

		const response = await answer();

		expect(response.statusCode).toBe(status);
		validate(JSON.parse(response.body));
		expect(validate.errors).toBeNull();
	});

	it('describes a tender without a score, a deadline or a description', async () => {
		const empty = tender({
			id: ID,
			deadline: null,
			description: null,
			lots: [{ title: '1', description: null }],
		});
		const validate = ajv.compile({ $ref: schemaPath(ApiPath.DETAILS, 200) });

		const response = await request(`/api/tenders/${ID}`, {
			storage: fakeStorage({ get: async () => empty }),
		});

		validate(JSON.parse(response.body));
		expect(validate.errors).toBeNull();
	});
});
