# Tender Radar

Helps a small environmental engineering office find the public tenders worth its time. Every working day it collects new Polish notices from [TED](https://ted.europa.eu), the EU's public procurement journal. Claude scores how well each one fits the office, and a web app shows the ranked list.

**[Open the live app](https://d1s5mhfw64dgvc.cloudfront.net/en/)** (also [in Polish](https://d1s5mhfw64dgvc.cloudfront.net/))

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/list-dark.png">
  <img src="docs/screenshots/list-light.png" alt="The tender list: each tender has a score, a short reason and the days left to its deadline">
</picture>

Searching TED by category returns a lot of noise: a search for water and sewage work also finds building renovations and hospital catering. Someone has to open each notice to find out. Here the model does that first pass, and a person decides:

- Every score has a short reason and a link to the original notice.
- The list can be searched, filtered and sorted, and tenders can be marked as interesting or not. The marks stay in the browser, so there are no accounts.
- The app is in Polish and English. The titles stay in the language of the notice.

The office is an example: a small team that designs river, flood protection and sewage works in southern Poland, and doesn't build them. Its profile is in [office-profile.json](libs/api/scoring/src/lib/office-profile.json).

## How it works

1. A scheduled job fetches the notices of the last weeks from TED. A correction updates the tender it belongs to.
2. A second job sends the open tenders without a current score to Claude, and checks each answer against a schema before saving it.
3. A read-only API serves the saved results to the Angular app. Opening a page never calls the model.

It runs on AWS: Lambda, DynamoDB, and S3 behind CloudFront. The web app, the backend and the infrastructure are all TypeScript, in one Nx repository. [docs/architecture.md](docs/architecture.md) has the diagram, the layout and the reasons for the main decisions.

## How good the scores are

Claude compares the text of a notice with the office profile and gives a score from 0 to 100. From 80 it's a good fit, from 40 a possible one.

Two models were measured on 30 real notices, 10 for each group:

| | Haiku 5.5 (in use) | Sonnet 5.5 |
|---|---|---|
| In the right group | 27 of 30 | 29 of 30 |
| Good fits scored below 40 | 0 | 0 |
| Cost per 1,000 tenders | $0.80 | $11.80 |

Both found all 10 good fits. Where it fails:

- **Haiku lets too much through.** Its three mistakes were poor fits scored as possible ones: road bridges over rivers, the renovation of a building, and the construction of a sewage treatment plant.
- **The test is small, and its labels aren't an expert's.** Claude Opus 5.5 made them from the office profile. They show whether the scores follow the profile, not what a real office would choose.

[docs/scoring](docs/scoring/README.md) has the method, every score and the reasons for the choice of model.

## Run it locally

You need Git and the Node.js version in [.nvmrc](.nvmrc). You don't need an AWS account, and only scoring needs an API key.

1. Get the code and install the packages:

   ```
   git clone https://github.com/kpawelczak/tender-radar.git
   cd tender-radar
   npm ci
   ```

2. Copy the example settings. They work as they are:

   ```
   cp .env.example .env
   ```

3. Fetch the current tenders from TED. This is free, and saves them in `data/tenders.json`:

   ```
   npm run fetch-tenders
   ```

4. Start the app in English, and open http://localhost:4200:

   ```
   npm start -- --configuration=english
   ```

   `npm start` alone serves it in Polish. The language switch works only in the production build.

The tenders say "Not scored yet" until you score them. **Scoring costs money:** put a key from the [Claude Console](https://platform.claude.com) in `.env` as `ANTHROPIC_API_KEY`, then run:

```
npm run score-tenders
```

One run makes at most 50 calls, newest tenders first, which costs about $0.04 with Haiku 5.5. `SCORING_MAX_CALLS` changes the limit. Reload the page to see the scores.

To check a change:

```
npx nx run-many -t lint test build
```

[CLAUDE.md](CLAUDE.md) has the other checks and the conventions, and [docs/deployment.md](docs/deployment.md) has the steps to deploy to AWS.

## Data and limits

The notices come from TED's public search API, which needs no key. According to [TED's legal notice](https://ted.europa.eu/en/legal-notice), they can be reused freely, also commercially, unless otherwise noted. Only the notice published on TED is authentic, so check it before you decide. This project isn't connected to the EU.

- **TED mostly lists larger tenders.** Publishing there is required only above the [EU thresholds](https://ted.europa.eu/en/simap/european-public-procurement), so many smaller Polish tenders never appear.
- **Claude reads only the notice.** The attached documents often have the details, and they aren't part of the score.
- **Not every tender has a score.** Each run has a limit of calls and starts with the newest, so older ones can wait.
