import { createServer } from 'node:http';
import { requiredCount } from '@tender-radar/api/core';
import { handler } from './tenders-api';

/** Serves the Lambda function's answers during development. */
const server = createServer(async (request, response) => {
	const { pathname } = new URL(request.url ?? '/', 'http://localhost');
	const { statusCode, headers, body } = await handler({
		rawPath: pathname,
		requestContext: { http: { method: request.method ?? 'GET' } },
	});
	// A new fetch shows after a reload, not after 5 minutes.
	response.writeHead(statusCode, { ...headers, 'cache-control': 'no-store' }).end(body);
});

const port = requiredCount(process.env, 'API_PORT');
server.listen(port, 'localhost', () =>
	console.info(`The API is on http://localhost:${port}/api/tenders`),
);
