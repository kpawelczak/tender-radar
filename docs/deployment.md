# Deployment

Everything on AWS is described in `apps/infra`, and one command creates or updates it:

```
npm run deploy
```

It builds the app, deploys it to Frankfurt (`eu-central-1`) and prints the site's address as `SiteUrl`. There is one environment, the live one.

## Before the first deployment

1. Install the AWS CLI and sign in to the account. If the sign-in is in a named profile, set `AWS_PROFILE` to its name.
2. Prepare the account for CDK, with the account's number in place of `<account>`. `aws sts get-caller-identity` shows it.

   ```
   npx cdk bootstrap aws://<account>/eu-central-1
   ```

3. Copy `.env.example` to `.env` and fill in `ALERT_EMAIL`. If you change `JOB_SCHEDULE`, check that `JOB_ALERT_AFTER_HOURS` is still a few hours longer than its longest gap. The deployment also takes the settings of the jobs from this file. It doesn't use `ANTHROPIC_API_KEY`.

Then run `npm run deploy`.

## After the first deployment

1. AWS sends an email to `ALERT_EMAIL`. Confirm the subscription in it, or no alert arrives.
2. Test the alert while the Claude API key is still missing. Scoring can't start without it, so this run fails and costs nothing:

   ```
   aws lambda invoke --function-name tender-radar-score-tenders --invocation-type Event --region eu-central-1 dist/response.json
   ```

3. Enter the key in the AWS Console, in Systems Manager under Parameter Store, with Frankfurt as the region. Create a parameter named `/tender-radar/anthropic-api-key` with the tier Standard, the type SecureString and the default KMS key.
4. Start the first run, or wait for the schedule. This one calls Claude, up to `SCORING_MAX_CALLS` times:

   ```
   aws lambda invoke --function-name tender-radar-fetch-tenders --invocation-type Event --region eu-central-1 dist/response.json
   ```

Keep `--invocation-type Event` in both commands. Without it, AWS neither starts the scoring after the fetch nor sends an alert.

## The readable address

CloudFront's own address is a random name, so visitors use https://przetargio.pages.dev. It's a free Cloudflare Pages project with one script, `apps/web/hosting/cloudflare/_worker.js`, which passes every request on to CloudFront. `npm run deploy` doesn't touch it, and it needs no update when the app changes.

To set it up, create a Cloudflare account and run these once:

```
npx wrangler@4 login
npx wrangler@4 pages project create przetargio --production-branch master --compatibility-date 2026-12-01
npx wrangler@4 pages secret put SITE_URL --project-name przetargio
npx wrangler@4 pages deploy apps/web/hosting/cloudflare --project-name przetargio --branch master
```

The second command prints the address. If the name is taken, Cloudflare adds random characters to it. The third one asks for the value: the `SiteUrl` that `npm run deploy` prints. After a change of the script or of `SITE_URL`, run the last command again.

In the first minutes after publishing, some requests can fail with the error 522.

The free plan allows 100,000 requests a day, and one visit makes several. Above that, the address shows an error until midnight UTC, and CloudFront's own address keeps working.

## The daily run

`JOB_SCHEDULE` starts the fetch, a fetch that worked starts the scoring, and a scoring that worked renders the Polish pages with the saved tenders. AWS tries a failed fetch or rendering two more times. It doesn't repeat a failed scoring run, because each one can use the whole limit of calls. Either way the next run catches up: it reads the last weeks again and scores what has no score yet.

A deployment that changes the web app also renders the pages, once its files are uploaded. To render them by hand, which never calls Claude:

```
aws lambda invoke --function-name tender-radar-render-pages --invocation-type Event --region eu-central-1 dist/response.json
```

`ALERT_EMAIL` gets an email when:

- the fetch or the rendering fails, after the two repeats, or the scoring fails;
- the scoring scored nothing because every score failed, such as after the credit ran out. One failed score doesn't stop the run, so the run fails at the end, once it has tried them all;
- the fetch hasn't started for `JOB_ALERT_AFTER_HOURS` hours. The alarm `tender-radar-no-run` in CloudWatch sends it, so a schedule that is disabled or broken is noticed too. It sends one email and stays in the alarm state until the next run. CloudWatch looks back at most 7 days, so a schedule with a longer gap can't have this alert.

To test the last one, set `JOB_ALERT_AFTER_HOURS=1` in `.env`, deploy, and wait two hours with no run. Restore the setting and deploy again afterwards.

The logs are in CloudWatch for a month, under `/aws/lambda/tender-radar-<function>`.

To change a setting, change it in `.env` and deploy again. To change the key, edit the parameter. The next run uses it.

## Deleting it

Delete the stack `TenderRadar` in the CloudFormation console. The table stays, because scoring everything again costs money, and so does the parameter with the key.

A new deployment can't create a table that already exists. Import the old one into the stack first, or set another name in `TENDERS_TABLE`.
