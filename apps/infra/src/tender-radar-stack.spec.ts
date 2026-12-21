import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Environment } from '@tender-radar/api/core';
import { App, AssetStaging } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { TenderRadarStack } from './tender-radar-stack';

interface Grant {
	role: string;
	action: string;
}

interface Statement {
	actions: string[];
	resource: unknown;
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

function onlyId(template: Template, type: string): string {
	const ids = Object.keys(template.findResources(type));
	if (ids.length !== 1) throw new Error(`${ids.length} resources of the type ${type}`);
	return ids[0];
}

/** What the policies of a function's role allow, on which resources. */
function statements(template: Template, functionName: string): Statement[] {
	const role = roleId(template, functionName);
	return Object.values(template.findResources('AWS::IAM::Policy'))
		.filter(({ Properties }) => Properties.Roles.some(({ Ref }: { Ref: string }) => Ref === role))
		.flatMap(({ Properties }) => Properties.PolicyDocument.Statement)
		.map(({ Action, Resource }: { Action: string | string[]; Resource: unknown }) => ({
			actions: [Action].flat().sort(),
			resource: Resource,
		}));
}

/** The function that the trigger after a deployment invokes, as the logical ID of its version. */
function renderedVersion(template: Template): string {
	const { Properties } =
		template.findResources('Custom::Trigger')[onlyId(template, 'Custom::Trigger')];
	return Properties.HandlerArn.Ref;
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

	function createTemplate(
		environment: Environment = SETTINGS,
		webServerFolder = join(folder, 'web-server'),
	): Template {
		// CDK keeps the hash of a folder for the whole process. The template reads it as it is now.
		AssetStaging.clearAssetHashCache();
		const app = new App({ outdir: join(folder, 'cdk') });
		const stack = new TenderRadarStack(app, 'TenderRadar', {
			environment,
			apiFolder: join(folder, 'api'),
			webFolder: join(folder, 'web'),
			webServerFolder,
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

	it('starts the rendering when a scoring run worked, and sends the alert when a rendering failed', () => {
		const template = createTemplate();

		const renderId = functionId(template, 'tender-radar-render-pages');
		template.hasResourceProperties('AWS::Lambda::EventInvokeConfig', {
			FunctionName: { Ref: functionId(template, 'tender-radar-score-tenders') },
			DestinationConfig: Match.objectLike({
				OnSuccess: { Destination: { 'Fn::GetAtt': [renderId, 'Arn'] } },
			}),
		});
		template.hasResourceProperties('AWS::Lambda::EventInvokeConfig', {
			FunctionName: { Ref: renderId },
			DestinationConfig: {
				OnFailure: { Destination: { Ref: onlyId(template, 'AWS::SNS::Topic') } },
			},
		});
	});

	it('gives the render function the server build, and where to save the pages', () => {
		const template = createTemplate();

		template.hasResourceProperties('AWS::Lambda::Function', {
			FunctionName: 'tender-radar-render-pages',
			Layers: [{ Ref: Match.stringLikeRegexp('^WebServer') }],
			Environment: {
				Variables: Match.objectLike({
					WEB_SERVER_FOLDER: '/opt',
					PAGES_BUCKET: { Ref: onlyId(template, 'AWS::S3::Bucket') },
					READY_PAGES_STORE: {
						'Fn::GetAtt': [onlyId(template, 'AWS::CloudFront::KeyValueStore'), 'Arn'],
					},
				}),
			},
		});
	});

	it('lets the render function read the table, and do nothing else with it', () => {
		const template = createTemplate();

		const actions = statements(template, 'tender-radar-render-pages')
			.flatMap(({ actions }) => actions)
			.filter((action) => action.startsWith('dynamodb:'));

		expect(actions.sort()).toEqual(['dynamodb:BatchGetItem', 'dynamodb:GetItem', 'dynamodb:Query']);
	});

	it('lets the render function write to the folder of the ready pages, and nowhere else in the bucket', () => {
		const template = createTemplate();

		const s3 = statements(template, 'tender-radar-render-pages').filter(({ actions }) =>
			actions.some((action) => action.startsWith('s3:')),
		);

		expect(s3).toEqual([
			{
				actions: expect.arrayContaining(['s3:PutObject']),
				// CloudFront's rule sends visitors to this folder, so a rename must fail here.
				resource: {
					'Fn::Join': [
						'',
						[{ 'Fn::GetAtt': [onlyId(template, 'AWS::S3::Bucket'), 'Arn'] }, '/ready/*'],
					],
				},
			},
		]);
		expect(s3[0].actions.filter((action) => !action.startsWith('s3:Put'))).toEqual(['s3:Abort*']);
	});

	it('lets the render function read and update only its KeyValueStore', () => {
		const template = createTemplate();

		const keyValues = statements(template, 'tender-radar-render-pages').filter(({ actions }) =>
			actions.some((action) => action.startsWith('cloudfront-keyvaluestore:')),
		);

		expect(keyValues).toEqual([
			{
				actions: [
					'cloudfront-keyvaluestore:DescribeKeyValueStore',
					'cloudfront-keyvaluestore:ListKeys',
					'cloudfront-keyvaluestore:UpdateKeys',
				],
				resource: { 'Fn::GetAtt': [onlyId(template, 'AWS::CloudFront::KeyValueStore'), 'Arn'] },
			},
		]);
	});

	it('lets the CloudFront rule for the pages look up the KeyValueStore', () => {
		const template = createTemplate();

		template.hasResourceProperties('AWS::CloudFront::Function', {
			FunctionConfig: Match.objectLike({
				KeyValueStoreAssociations: [
					{
						KeyValueStoreARN: {
							'Fn::GetAtt': [onlyId(template, 'AWS::CloudFront::KeyValueStore'), 'Arn'],
						},
					},
				],
			}),
		});
	});

	it('renders the pages after a deployment, without waiting, once the pages of the build are uploaded', () => {
		const template = createTemplate();

		const triggerId = onlyId(template, 'Custom::Trigger');
		const { Properties, DependsOn } = template.findResources('Custom::Trigger')[triggerId];
		expect(Properties.InvocationType).toBe('Event');
		expect(DependsOn).toEqual(expect.arrayContaining([expect.stringMatching(/^WebIndex/)]));
		template.hasResource('AWS::Lambda::Version', {
			Properties: { FunctionName: { Ref: functionId(template, 'tender-radar-render-pages') } },
		});
		expect(Object.keys(template.findResources('AWS::Lambda::Version'))).toEqual([
			renderedVersion(template),
		]);
	});

	it('renders the pages again after a deployment that changes the server build', () => {
		const build = join(folder, 'changed-build');
		mkdirSync(build);
		writeFileSync(join(build, 'main.server.mjs'), 'export const version = 1;');
		const before = renderedVersion(createTemplate(SETTINGS, build));

		writeFileSync(join(build, 'main.server.mjs'), 'export const version = 2;');
		const after = renderedVersion(createTemplate(SETTINGS, build));

		expect(after).not.toBe(before);
	});

	it('does not render the pages again after a deployment with the same server build', () => {
		const build = join(folder, 'same-build');
		mkdirSync(build);
		writeFileSync(join(build, 'main.server.mjs'), 'export const version = 1;');
		const before = renderedVersion(createTemplate(SETTINGS, build));

		const after = renderedVersion(createTemplate(SETTINGS, build));

		expect(after).toBe(before);
	});

	it.each(Object.keys(SETTINGS))('names the setting %s when it is missing', (name) => {
		const environment = { ...SETTINGS, [name]: undefined };

		expect(() => createTemplate(environment)).toThrow(`The setting ${name} is missing`);
	});
});
