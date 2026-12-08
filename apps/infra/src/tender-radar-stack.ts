import { join } from 'node:path';
import { Environment, requiredSetting } from '@tender-radar/api/core';
import { StorageKind, tenderTable } from '@tender-radar/api/storage';
import {
	CfnOutput,
	CfnResource,
	Duration,
	RemovalPolicy,
	Stack,
	StackProps,
	TimeZone,
} from 'aws-cdk-lib';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import {
	CachePolicy,
	Distribution,
	Function as CloudFrontFunction,
	FunctionCode,
	FunctionEventType,
	FunctionRuntime,
	PriceClass,
	ResponseHeadersPolicy,
	ViewerProtocolPolicy,
} from 'aws-cdk-lib/aws-cloudfront';
import { FunctionUrlOrigin, S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { ITable, Table } from 'aws-cdk-lib/aws-dynamodb';
import {
	Architecture,
	Code,
	Function as LambdaFunction,
	FunctionProps,
	FunctionUrlAuthType,
	Runtime,
} from 'aws-cdk-lib/aws-lambda';
import { LambdaDestination, SnsDestination } from 'aws-cdk-lib/aws-lambda-destinations';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { BlockPublicAccess, Bucket } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, CacheControl, Source } from 'aws-cdk-lib/aws-s3-deployment';
import { Schedule, ScheduleExpression } from 'aws-cdk-lib/aws-scheduler';
import { LambdaInvoke } from 'aws-cdk-lib/aws-scheduler-targets';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { EmailSubscription } from 'aws-cdk-lib/aws-sns-subscriptions';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';

export interface TenderRadarStackProps extends StackProps {
	/** The settings that the jobs also use, and those for the deployment. */
	environment: Environment;
}

/** Entered by hand, because CloudFormation can't create an encrypted parameter. */
const API_KEY_PARAMETER = '/tender-radar/anthropic-api-key';

const MONTHLY_BUDGET_USD = 5;

/** The longest that Lambda allows. */
const JOB_TIMEOUT = Duration.minutes(15);

/** This file is bundled to `dist/apps/infra`, next to what it deploys. */
const API_FOLDER = join(__dirname, '../api');
const WEB_FOLDER = join(__dirname, '../web/browser');

/**
 * The app's pages have no files of their own, so `index.html` answers for them. Every other address
 * stays as it is, and a missing file is still an error.
 */
const SHOW_APP_PAGES = `
function handler(event) {
	var request = event.request;
	if (/^\\/tenders\\/[^/]+\\/?$/.test(request.uri)) request.uri = '/index.html';
	return request;
}
`;

/** Everything that runs on AWS. Nothing in it is billed by the hour. */
export class TenderRadarStack extends Stack {
	private readonly environmentSettings: Environment;
	private readonly table: ITable;

	constructor(scope: Construct, id: string, { environment, ...props }: TenderRadarStackProps) {
		super(scope, id, props);
		this.environmentSettings = environment;
		this.table = this.createTable();

		const email = this.setting('ALERT_EMAIL');
		this.createJobs(email);
		this.createBudget(email);
		this.createSite(this.createApi());
	}

	private createTable(): ITable {
		const name = this.setting('TENDERS_TABLE');
		const table = new CfnResource(this, 'Tenders', {
			type: 'AWS::DynamoDB::Table',
			properties: {
				...tenderTable(name),
				PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
				DeletionProtectionEnabled: true,
			},
		});
		// Scoring everything again costs money.
		table.applyRemovalPolicy(RemovalPolicy.RETAIN);
		return Table.fromTableAttributes(this, 'TendersTable', {
			tableArn: table.getAtt('Arn').toString(),
			grantIndexPermissions: true,
		});
	}

	private createApi(): LambdaFunction {
		const api = this.createFunction('Api', 'tenders-api', { timeout: Duration.seconds(10) });
		this.table.grant(api, 'dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:BatchGetItem');
		return api;
	}

	/** The schedule starts the fetch, and a fetch that worked starts the scoring. */
	private createJobs(email: string): void {
		const alerts = new Topic(this, 'Alerts', { displayName: 'Tender Radar' });
		alerts.addSubscription(new EmailSubscription(email));
		const onFailure = new SnsDestination(alerts);

		const score = this.createFunction('Score', 'score-tenders', {
			timeout: JOB_TIMEOUT,
			environment: {
				...this.settings('SCORING_MODEL', 'SCORING_MAX_CALLS'),
				ANTHROPIC_API_KEY_PARAMETER: API_KEY_PARAMETER,
			},
			// A retry could use the whole limit of calls again.
			retryAttempts: 0,
			onFailure,
		});
		this.table.grant(score, 'dynamodb:Query', 'dynamodb:BatchGetItem', 'dynamodb:UpdateItem');
		StringParameter.fromSecureStringParameterAttributes(this, 'ApiKey', {
			parameterName: API_KEY_PARAMETER,
		}).grantRead(score);

		const fetch = this.createFunction('Fetch', 'fetch-tenders', {
			timeout: JOB_TIMEOUT,
			environment: this.settings(
				'TED_API_URL',
				'TED_CATEGORIES',
				'TED_COUNTRY',
				'TED_LOOK_BACK_DAYS',
			),
			onSuccess: new LambdaDestination(score),
			onFailure,
		});
		this.table.grant(fetch, 'dynamodb:BatchGetItem', 'dynamodb:PutItem');

		new Schedule(this, 'Schedule', {
			schedule: ScheduleExpression.expression(
				`cron(${this.setting('JOB_SCHEDULE')})`,
				TimeZone.EUROPE_WARSAW,
			),
			target: new LambdaInvoke(fetch),
		});
	}

	private createBudget(email: string): void {
		new CfnBudget(this, 'Budget', {
			budget: {
				budgetType: 'COST',
				timeUnit: 'MONTHLY',
				budgetLimit: { amount: MONTHLY_BUDGET_USD, unit: 'USD' },
			},
			notificationsWithSubscribers: [
				{
					notification: {
						notificationType: 'ACTUAL',
						comparisonOperator: 'GREATER_THAN',
						threshold: 100,
					},
					subscribers: [{ subscriptionType: 'EMAIL', address: email }],
				},
			],
		});
	}

	/** The web app and the API share one address. Only CloudFront can reach what is behind it. */
	private createSite(api: LambdaFunction): void {
		const bucket = new Bucket(this, 'Web', {
			blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
			enforceSSL: true,
			autoDeleteObjects: true,
			removalPolicy: RemovalPolicy.DESTROY,
		});
		const apiUrl = api.addFunctionUrl({ authType: FunctionUrlAuthType.AWS_IAM });
		const distribution = new Distribution(this, 'Site', {
			comment: 'Tender Radar',
			defaultRootObject: 'index.html',
			priceClass: PriceClass.PRICE_CLASS_100,
			defaultBehavior: {
				origin: S3BucketOrigin.withOriginAccessControl(bucket),
				viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
				responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
				functionAssociations: [
					{
						eventType: FunctionEventType.VIEWER_REQUEST,
						function: new CloudFrontFunction(this, 'AppPages', {
							code: FunctionCode.fromInline(SHOW_APP_PAGES),
							runtime: FunctionRuntime.JS_2_0,
						}),
					},
				],
			},
			additionalBehaviors: {
				'/api/*': {
					origin: FunctionUrlOrigin.withOriginAccessControl(apiUrl),
					viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
					responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
					// The API's own cache headers decide for how long. Nothing but the path counts, so
					// a made-up query doesn't reach the function.
					cachePolicy: new CachePolicy(this, 'ApiCache', {
						minTtl: Duration.seconds(0),
						defaultTtl: Duration.seconds(0),
						enableAcceptEncodingGzip: true,
						enableAcceptEncodingBrotli: true,
					}),
				},
			},
		});
		this.uploadWeb(bucket, distribution);
		new CfnOutput(this, 'SiteUrl', { value: `https://${distribution.domainName}` });
	}

	/** The old files stay, so a page that is still open keeps working. */
	private uploadWeb(bucket: Bucket, distribution: Distribution): void {
		const files = new BucketDeployment(this, 'WebFiles', {
			destinationBucket: bucket,
			sources: [Source.asset(WEB_FOLDER, { exclude: ['index.html'] })],
			cacheControl: [CacheControl.fromString('public, max-age=31536000, immutable')],
			prune: false,
		});
		const index = new BucketDeployment(this, 'WebIndex', {
			destinationBucket: bucket,
			sources: [Source.asset(WEB_FOLDER, { exclude: ['*', '!index.html'] })],
			cacheControl: [CacheControl.noCache()],
			prune: false,
			distribution,
			distributionPaths: ['/', '/index.html'],
		});
		index.node.addDependency(files);
	}

	private createFunction(
		id: string,
		file: string,
		{ environment, ...props }: Partial<FunctionProps>,
	): LambdaFunction {
		const functionName = `tender-radar-${file}`;
		return new LambdaFunction(this, id, {
			functionName,
			runtime: Runtime.NODEJS_22_X,
			architecture: Architecture.ARM_64,
			memorySize: 512,
			code: Code.fromAsset(API_FOLDER, { exclude: ['*', `!${file}.mjs`] }),
			handler: `${file}.handler`,
			environment: {
				TENDER_STORAGE: StorageKind.DYNAMODB,
				...this.settings('TENDERS_TABLE'),
				...environment,
			},
			logGroup: new LogGroup(this, `${id}Logs`, {
				logGroupName: `/aws/lambda/${functionName}`,
				retention: RetentionDays.ONE_MONTH,
				removalPolicy: RemovalPolicy.DESTROY,
			}),
			...props,
		});
	}

	private setting(name: string): string {
		return requiredSetting(this.environmentSettings, name);
	}

	private settings(...names: string[]): Record<string, string> {
		return Object.fromEntries(names.map((name) => [name, this.setting(name)]));
	}
}
