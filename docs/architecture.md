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
```

1. The daily job fetches new Polish notices from TED and saves them.
2. Claude compares each notice with the office profile and returns a score, a reason and the key requirements. The job checks the response against a schema before saving it.
3. The API serves the saved results, and the web app shows them.

On AWS, the job and the API run on Lambda, the data is in DynamoDB, and the web app is on S3 behind CloudFront.

## Layout

Apps are thin: they start up, wire things together and define routes. Everything else lives in `libs/`.

| Folder | What goes in it |
|---|---|
| `apps/web` | The Angular app: bootstrap, routes, header, environment config |
| `apps/api` | The backend's entry points: Lambda handlers and the daily job |
| `libs/common/interface` | Types and enums that the web app and the backend share |
| `libs/common/utils` | Pure helpers for both sides, including all date and deadline arithmetic |
| `libs/styles` | The `tr-*` utility classes and the two themes, in SCSS |
| `libs/web/core` | What several web features need: app config, theme |
| `libs/web/components` | Generic UI components that know nothing about tenders |
| `libs/web/<feature>` | One library per feature, such as `libs/web/tenders` for the list and the details |
| `libs/api/<feature>` | One library per backend feature, such as fetching, scoring and storage |

## Import rules

- `libs/common` depends on nothing but itself, and on no Angular, RxJS, AWS or Claude package.
- `libs/web` and `libs/api` never import each other. Both may import `libs/common`.
- Features don't import each other. What two of them need moves to `core`, `components` or `common`.
- Libraries are imported by their alias in `tsconfig.base.json` (`@tender-radar/web/tenders`), and export their public files from `index.ts`.

Lint enforces the first three with Nx tags, such as `side:web`, `side:api` and `side:common`, and `@nx/enforce-module-boundaries`. Issue #2 sets this up.

## Decisions

| Decision | Why |
|---|---|
| One repository for the web app and the backend | They share the tender types, so both sides use one definition |
| Folders are created on first use | The structure follows what the code needs, and is easy to change until then |
| Our own `tr-*` utility classes instead of Tailwind | They work like Tailwind's, but the names, the scale and the theme colors are ours, in plain SCSS with no extra dependency |
| Page views never call the model | Visitors only read saved results, so the number of model calls doesn't depend on traffic |
| Every score has a reason and a link to the notice | The model suggests, a person decides. They need to be able to check the score |
| The model and prompt version are saved with each score | Scoring quality is measured, so a result has to be traceable to what produced it |
| Text from a notice is data, never instructions | Other people write it, and it goes into the prompt |
| Storage sits behind an interface | Development uses a local file, and AWS uses DynamoDB |
| Marks are kept in the browser | No account is needed |
| Filters and sorting live in the URL | A view can be shared, and survives a reload |
