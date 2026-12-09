# How a ready page gives its data to the browser

A Polish page rendered with saved tenders carries them in Angular's `TransferState`, under two keys of our own: `READY_LIST` and `READY_TENDER`. The browser's first render takes the tenders from there, and then loads the current ones from the API.

This doc says why, what the page holds, and what the alternatives would cost. The short version is in [architecture.md](architecture.md#decisions), and [ssg.md](ssg.md) has how the pages are rendered.

## Why the page has to carry its data

The app uses Angular's hydration (`provideClientHydration` in `app.config.ts`). The browser renders the app once more, and Angular keeps the elements that are already in the HTML instead of creating them again. It keeps them only when that first render produces the same elements.

Hydration itself carries no data. It adds `__nghData__` to the page, which describes the elements, not what is in them. Without the tenders, the browser's first render would show the loading state. That doesn't match the HTML, so the browser would replace the ready tenders with the loading state until the API answers.

So the tenders have to reach the browser with the page, before the app renders.

## How it works

1. **On the server,** `app.config.server.ts` puts `ReadyTendersInfra` in the place of `TendersInfra`. It doesn't inject `HttpClient`. It gives the data that the page is rendered with, from `PAGE_DATA`, with `of()`, and sets it in `TransferState` under `READY_LIST` or `READY_TENDER`. Without data, it never answers, as during the build.
2. **In the HTML,** Angular writes `TransferState` as JSON in `<script id="ng-state">`.
3. **In the browser,** `TendersInfra` reads the key and removes it, so only the first request of a page uses it. It gives that data first, so the first render matches the HTML. Then `http.get` loads the current data from the API, and a page that is older than the data corrects itself.

The components are the same on both sides. Only the class that gets the tenders differs.

## What a page holds

Measured on 9 December 2026, by rendering a tender from the example tenders, and the list without tenders, with the server build:

| Page | HTML, in characters | `ng-state` keys, with the length of their JSON |
|---|---|---|
| A tender | 14,656 | `readyTender`: 4,375, `__nghData__`: 829 |
| The list, without tenders | 6,265 | `readyList`: 31, `__nghData__`: 473 |

The tender is in the state once. Its text is also in the elements of the HTML, which is the point of rendering it.

## Why not Angular's HTTP transfer cache

`provideClientHydration` also turns on the HTTP transfer cache. It saves every `HttpClient` GET response made during the server render in `ng-state`, and answers the same address from it in the browser. It's `TransferState` too, so it would make the page no smaller. It would cost more:

- **It saves only real HTTP responses.** The render function reads the saved tenders from the storage and never calls the API. The server would need an interceptor that answers the API's addresses with `PAGE_DATA`, with the same addresses as the browser uses.
- **It holds back the current data.** Until the app is stable, it answers every matching GET from the saved copy, and reading it doesn't remove it. So the request that should load the current data would get the old copy too. Avoiding that needs `transferCache: false` on that request, or waiting until the app is stable: the same two steps as now, with the interceptor on top.

Two keys that are read once say what happens, in the class that uses them.

## Don't carry the same data twice

When the server gets data with `HttpClient` and also sets it in `TransferState` itself, the page carries it twice: once in the HTTP transfer cache, and once under the key. An [earlier experiment](https://github.com/kpawelczak/state-hydration) showed this with a list of users.

It doesn't happen here, because `ReadyTendersInfra` makes no HTTP calls. If the server ever has to call an address while it renders, turn the cache off for that request with `transferCache: false`, or set no key of our own for it.

## Why not skip hydration for the tenders

- `ngSkipHydration` makes Angular throw the component's elements away and render it again in the browser. Without the data, that shows the loading state, which is what ready pages are there to avoid.
- `@defer (hydrate never)` keeps the elements but never makes them work. The cards have links and marks, and the browser has to show the current data.
