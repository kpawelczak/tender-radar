import { App } from 'aws-cdk-lib';
import { TenderRadarStack } from './tender-radar-stack';

new TenderRadarStack(new App(), 'TenderRadar', {
	env: { account: process.env['CDK_DEFAULT_ACCOUNT'], region: 'eu-central-1' },
	environment: process.env,
});
