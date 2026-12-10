import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Environment } from '@tender-radar/api/core';
import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { TenderRadarStack } from './tender-radar-stack';

interface Grant {
	role: string;
	action: string;
}

const SETTINGS: Environment = {
	ALERT_EMAIL: 'alerts@example.com',
	JOB_ALERT_AFTER_HOURS: '80',
	JOB_SCHEDULE: '0 11 ? * MON-FRI *',
	SCORING_MAX_CALLS: '50',
	SCORING_MODEL: 'some-model',
	TED_API_URL: 'https://ted.example.com',
	TED_CATEGORIES: '7132*',
	TED_COUNTRY: 'POL',
	TED_LOOK_BACK_DAYS: '45',
	TENDERS_TABLE: 'tenders',
};

function functionId(template: Template, name: string): string {
	const functions = template.findResources('AWS::Lambda::Function', {
		Properties: { FunctionName: name },
	});
	const [id] = Object.keys(functions);
	if (!id) throw new Error(`No function with the name ${name}`);
	return id;
}

function roleId(template: Template, functionName: string): string {
	const id = functionId(template, functionName);
	const { Properties } = template.findResources('AWS::Lambda::Function')[id];
	return Properties.Role['Fn::GetAtt'][0];
}

/** Every action that a policy in the template allows, with the role that gets it. */
function grants(template: Template): Grant[] {
	return Object.values(template.findResources('AWS::IAM::Policy')).flatMap(({ Properties }) => {
		const statements: { Action: string | string[] }[] = Properties.PolicyDocument.Statement;
		const roles: { Ref: string }[] = Properties.Roles;
		const actions = statements.flatMap(({ Action }) => Action);
		return roles.flatMap(({ Ref }) => actions.map((action) => ({ role: Ref, action })));
	});
}

describe('TenderRadarStack', () => {
	let folder: string;

	beforeAll(() => {
		folder = mkdtempSync(join(tmpdir(), 'tender-radar-stack-'));
		mkdirSync(join(folder, 'api'));
		mkdirSync(join(folder, 'web'));
		mkdirSync(join(folder, 'web-server'));
	});

	afterAll(() => rmSync(folder, { recursive: true, force: true }));

	function createTemplate(environment: Environment = SETTINGS): Template {
		const app = new App({ outdir: join(folder, 'cdk') });
		const stack = new TenderRadarStack(app, 'TenderRadar', {
			environment,
			apiFolder: join(folder, 'api'),
			webFolder: join(folder, 'web'),
			webServerFolder: join(folder, 'web-server'),
		});
		return Template.fromStack(stack);
	}

	it('never repeats a failed scoring run', () => {
		const template = createTemplate();

		template.hasResourceProperties('AWS::Lambda::EventInvokeConfig', {
			FunctionName: { Ref: functionId(template, 'tender-radar-score-tenders') },
			MaximumRetryAttempts: 0,
		});
	});

	it("leaves AWS's own retries on for a failed fetch", () => {
		const template = createTemplate();

		template.hasResourceProperties('AWS::Lambda::EventInvokeConfig', {
			FunctionName: { Ref: functionId(template, 'tender-radar-fetch-tenders') },
			MaximumRetryAttempts: Match.absent(),
		});
	});

	it('lets the API read the table and do nothing else', () => {
		const template = createTemplate();

		const role = roleId(template, 'tender-radar-tenders-api');
		const actions = grants(template)
			.filter((grant) => grant.role === role)
			.map(({ action }) => action);

		expect(actions.sort()).toEqual(['dynamodb:BatchGetItem', 'dynamodb:GetItem', 'dynamodb:Query']);
	});

	it('lets only the scoring read the Claude API key', () => {
		const template = createTemplate();

		const readers = grants(template)
			.filter(({ action }) => action === '*' || action.startsWith('ssm:'))
			.map(({ role }) => role);

		expect([...new Set(readers)]).toEqual([roleId(template, 'tender-radar-score-tenders')]);
	});

	it('keeps the table when the stack is deleted', () => {
		const template = createTemplate();

		template.hasResource('AWS::DynamoDB::Table', {
			DeletionPolicy: 'Retain',
			UpdateReplacePolicy: 'Retain',
			Properties: { TableName: 'tenders', DeletionProtectionEnabled: true },
		});
	});

	it('starts the fetch on the schedule from the settings, in Polish time', () => {
		const template = createTemplate({ ...SETTINGS, JOB_SCHEDULE: '30 6 ? * SUN *' });

		const fetchId = functionId(template, 'tender-radar-fetch-tenders');
		template.hasResourceProperties('AWS::Scheduler::Schedule', {
			ScheduleExpression: 'cron(30 6 ? * SUN *)',
			ScheduleExpressionTimezone: 'Europe/Warsaw',
			Target: { Arn: { 'Fn::GetAtt': [fetchId, 'Arn'] } },
		});
	});

	it.each(Object.keys(SETTINGS))('names the setting %s when it is missing', (name) => {
		const environment = { ...SETTINGS, [name]: undefined };

		expect(() => createTemplate(environment)).toThrow(`The setting ${name} is missing`);
	});
});
