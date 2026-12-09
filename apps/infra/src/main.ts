import { join } from 'node:path';
import { App } from 'aws-cdk-lib';
import { TenderRadarStack } from './tender-radar-stack';

new TenderRadarStack(new App(), 'TenderRadar', {
	env: { account: process.env['CDK_DEFAULT_ACCOUNT'], region: 'eu-central-1' },
	environment: process.env,
	// This file is bundled to `dist/apps/infra`, next to what it deploys.
	apiFolder: join(__dirname, '../api'),
	webFolder: join(__dirname, '../web/browser'),
	webServerFolder: join(__dirname, '../web/server'),
});
