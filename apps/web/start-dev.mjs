import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/**
 * Starts the web app in English and the API, with example tenders. Needs only Node.js: it
 * installs the packages if they are missing, and takes the settings from `.env.example`, not from
 * `.env`.
 */
process.loadEnvFile('.env.example');
process.env.TENDER_STORAGE = 'file';
// `apps/api/src/save-examples.ts` writes this file.
process.env.TENDERS_FILE = 'data/example-tenders.json';

// npm writes this file last, so it's missing after an interrupted installation too.
if (!existsSync('node_modules/.package-lock.json')) run('npm ci');
run('npx nx run api:save-examples');
run('npx nx serve web --configuration=english --open');

function run(command) {
	const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
	if (status !== 0) process.exit(status ?? 1);
}
