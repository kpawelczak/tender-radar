import { ApiRequest, ApiResponse, TendersApi } from '@tender-radar/api/tenders';
import { openStorage } from './open-storage';

const api = new TendersApi({
	storage: openStorage(process.env),
	logger: console,
	now: () => new Date(),
});

/** Started by AWS Lambda. */
export function handler(request: ApiRequest): Promise<ApiResponse> {
	return api.handle(request);
}
