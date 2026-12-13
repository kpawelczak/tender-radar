# Architecture

This is the direction, not a fixed plan. A folder is created by the first issue that needs it, so some of the folders below don't exist yet. An issue may change the architecture when it has a reason to, and updates this file in the same PR.

## How it fits together

```mermaid
flowchart LR
    TED[TED API] --> Job[Daily job]
    Job <--> Claude[Claude API]
    Job --> Storage[(Storage)]
    Storage --> API[Read-only REST API]
    API --> Web[Angular app]
    Storage --> Render[Daily rendering]
    Render --> Pages[(Ready pages)]
    Pages --> Web
```

1. The daily job fetches new Polish notices from TED and saves them as tenders. A correction updates the tender it belongs to.
2. Claude compares each notice with the office profile and returns a score, a reason and the key requirements, the last two in Polish and in English. The job checks the response against a schema before saving it.
3. The API serves the saved results, and the web app shows them. Its endpoints are described in `libs/api/tenders/openapi.json`.
4. After scoring, the Polish list and the page of every listed tender are rendered with the saved results, so a visitor sees the tenders before the scripts load. `docs/ssg.md` explains it.

On AWS, the job and the API run on Lambda, the data is in DynamoDB, and the web app is on S3 behind CloudFront. The daily job is three functions there: a schedule starts the fetch, a fetch that worked starts the scoring, and a scoring that worked starts the rendering. A deployment starts the rendering too. `docs/deployment.md` has the steps to deploy it.

## Layout

Apps are thin: they start up, wire things together and define routes. Everything else lives in `libs/`.

| Folder | What goes in it |
|---|---|
| `apps/web` | The Angular app: bootstrap, routes, the pages rendered during the build, header, environment config, the Polish translations, and the rule for which HTML answers an address |
| `apps/web-e2e` | The Playwright tests of the web app |
| `apps/api` | The backend's entry points: Lambda handlers and the daily job |
| `apps/infra` | Everything that runs on AWS, described with AWS CDK |
| `libs/common/interface` | Types and enums that the web app and the backend share |
| `libs/common/utils` | Pure helpers for both sides, including all date and deadline arithmetic |
| `libs/styles` | The `tr-*` utility classes and the two themes, in SCSS |
| `libs/web/core` | What several web features need: app config, language, theme, whether a page is being rendered ahead |
| `libs/web/components` | Generic UI components that know nothing about tenders |
| `libs/web/<feature>` | One library per feature, such as `libs/web/tenders` for the list and the details |
| `libs/api/core` | What several backend features need: the storage interface, reading settings |
| `libs/api/<feature>` | One library per backend feature, such as fetching, scoring, storage and the endpoints for tenders |

## Import rules

- `libs/common` depends on nothing but itself, and on no Angular, RxJS, AWS or Claude package.
- `libs/web` and `libs/api` never import each other. Both may import `libs/common`.
- Features don't import each other. What two of them need moves to `core`, `components` or `common`.
- Libraries are imported by their alias in `tsconfig.base.json` (`@tender-radar/web/tenders`), and export their public files from `index.ts`.

Lint enforces the first three with `@nx/enforce-module-boundaries` in `eslint.config.mjs`. Every project has one tag of each kind in its `project.json`:

| Tag | Projects |
|---|---|
| `side:web`, `side:api`, `side:common` | The side it belongs to. `libs/styles` is `side:web` |
| `type:app` | Everything in `apps/` |
| `type:feature` | `libs/web/<feature>` and `libs/api/<feature>` |
| `type:shared` | Every other library: `core`, `components`, `styles` and `libs/common` |

A library without tags can't be imported by a tagged project.

## Testing

Unit tests run in Vitest, for the web app and the backend. Playwright tests what a visitor does in the web app, at a desktop and a phone size. The Playwright tests and accessibility checks of a new screen have their own issue, which comes right after it.

Backend code is handed its storage, HTTP and Claude clients instead of creating them, so a test can pass in a fake one. Only the entry points in `apps/api` create the real ones.

| Part | How it's tested |
|---|---|
| Mapping notices, dates, filters | Plain unit tests, with saved TED responses as input |
| TED client | Fake HTTP responses, including paging, timeouts and retries |
| Scoring | A fake Claude client that returns valid, invalid and failed responses |
| API endpoints | The handler is called as a function with a sample request and in-memory storage |
| Storage | The same tests run against the local file version and DynamoDB Local. A fake client covers what DynamoDB Local never does, such as leaving keys unprocessed |
| Infrastructure | Checks on the CloudFormation template that CDK creates, without an AWS account |
| Web app flows | Playwright with fixed test data, so results don't depend on the day's notices |
| Scoring quality | Real Claude calls on the labelled notices, started by hand. The method and the results are in [docs/scoring](scoring/README.md) |

Automated tests never call TED, Claude or AWS.

## Decisions

| Decision | Why |
|---|---|
| A tender is a TED procedure, not a notice | TED publishes every correction as a new notice with a new number. The procedure identifier stays the same, so a moved deadline updates the tender instead of adding a second one |
| Every run reads the last weeks again | The first run and a missed day need no special handling. Saving the same notice twice changes nothing |
| One repository for the web app and the backend | They share the tender types, so both sides use one definition |
| Folders are created on first use | The structure follows what the code needs, and is easy to change until then |
| Our own `tr-*` utility classes instead of Tailwind | They work like Tailwind's, but the names, the scale and the theme colors are ours, in plain SCSS with no extra dependency |
| Page views never call the model | Visitors only read saved results, so the number of model calls doesn't depend on traffic |
| Every score has a reason and a link to the notice | The model suggests, a person decides. They need to be able to check the score |
| The model and the version of the prompt and profile are saved with each score | Scoring quality is measured, so a result has to be traceable to what produced it. When either one changes, the open tenders are scored again, so the list doesn't mix scores that mean different things |
| A score stays until the text it's based on changes | Every run reads the same notices again, and most corrections only move the deadline. Neither should cost another call |
| The prompt doesn't include the deadline | It moves, and then the saved reason would be wrong |
| Fetching and scoring are two commands | Fetching is free and needs no key. Scoring costs money |
| Text from a notice is data, never instructions | Other people write it, and it goes into the prompt |
| Storage sits behind an interface | Development uses a local file, and AWS uses DynamoDB. A setting picks one, and the example settings pick the file, so live data isn't changed by accident |
| The web app and the API share one address | CloudFront sends `/api/*` to the function that serves the API, so there is no CORS to set up. It also caches the responses, and is the only way to reach the function |
| An alarm notices a run that doesn't start | It watches the fetch's invocations and treats a day without one as failing. It needs no code of its own and also catches a schedule that is disabled or broken. The hours it waits are a setting, because the schedule is one |
| A scoring run in which every score failed counts as failed | One failed score doesn't stop the run, but when none worked, such as after the credit ran out, the run ends with an error. The alert for failed runs then sends the email |
| AWS doesn't repeat a failed scoring run | Every repeat could use the whole limit of calls again. The next run scores what is missing |
| The Claude API key is in Parameter Store | It's free there. The scoring function reads the key when it runs, so it's not in the code, the template or the function's settings |
| The list has its own index in DynamoDB | The index has no long texts and is sorted by the day a tender leaves the list. Loading the list stays fast and cheap as old tenders pile up |
| A write to DynamoDB checks that nothing changed in between | Fetching and scoring may run at the same time, and neither may undo what the other saved |
| Marks are kept in the browser | No account is needed |
| The browser filters and sorts the list | Marks exist only in the browser, and without the long texts the whole list is small enough to load at once |
| Filters and sorting live in the URL | A view can be shared, and survives a reload |
| The list renders every card, and the browser skips those off screen | `content-visibility: auto` makes a change to hundreds of cards take about 40 ms. Virtual scrolling would also save Angular's work, but it would break returning focus to an opened card, Tab, screen readers and find in page, and the cards have different heights. [list-performance.md](list-performance.md) has the measurements and what to try if the list gets slow |
| The build renders the Polish pages without tenders | The header and the filters are on screen before the scripts load. The tenders change every day, so the browser still loads them, and every tender's address gets the same empty details page. English is there to show the app to others, so the browser renders it. `docs/ssg.md` has the details |
| CSS shows what differs between the themes | Every visitor gets the same HTML, and only a script in the browser knows the theme |
| A rule in CloudFront picks the HTML file for a page's address | Only the addresses of the pages are rewritten. An error page for the whole site would also replace the 404 responses of the API. The server for the Playwright tests runs the same file, `apps/web/hosting/app-pages.js` |
| A free Cloudflare Pages address in front of CloudFront | CloudFront's own address is a random name, and a domain costs money every year. One script passes the requests on, so everything else stays on AWS, and a domain can replace it later |
| The Polish pages are rendered again after each daily run | Visitors, search engines and link previews get the tenders before the scripts load. The pages are rendered once a day, not on each visit, so the cost doesn't depend on traffic. Only the pages that changed are uploaded |
| CloudFront learns from a KeyValueStore which tenders have a ready page | A tender without one gets the empty details page instead of S3's error. The lookup runs in the rule that already picks the HTML. Lambda@Edge would be a second kind of code at the edge, in another region, and slow to change |
| A deployment renders the pages again | The ready pages point to the app's scripts, so a new version reaches them at once, not after the next daily run |
| A ready page carries its data in `TransferState`, under our own keys | Hydration keeps the rendered elements only when the browser's first render matches them, and carries no data. Angular's HTTP transfer cache saves only HTTP responses, and the server makes none. It would also answer the request for the current data with the old copy. [transfer-state.md](transfer-state.md) has the details |
| The backend loads the web app's server build when it renders pages | The two sides never import each other's code. The build is the contract: `renderPage` in `main.server.ts` takes an address and the saved data, and gives the HTML |
| Polish is at `/`, and English under `/en/` | The office is Polish, and English is there to show the app to others. The address decides the language, so no choice has to be saved |
| Visitors see the name Przetargio, in both languages | A Polish engineer may not understand "Tender Radar", and the address already says Przetargio. Tender Radar stays the name of the project: the repository, the code and what runs on AWS |
| Angular's built-in translations, with a build for each language | A missing translation fails the build, and a visitor loads only one language. Switching loads the page again, which is fine for something done rarely |
