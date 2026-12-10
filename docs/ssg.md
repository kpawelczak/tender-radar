# Static pages (SSG)

Static site generation means that the HTML of a page is rendered before anyone asks for it, and saved as a file. A visitor gets a page that is already there, and the app then starts in it.

This doc says how Tender Radar uses it and why. The short version of each decision is in [architecture.md](architecture.md#decisions).

## What is rendered, and when

| Page | Rendered | Tenders in the HTML | Status |
|---|---|---|---|
| Polish list and details | During the build | No, only the page around them while they load | Done in #28 |
| Polish list and every listed tender | After each daily run, and after a deployment | Yes | Done in #35 |
| English pages | In the browser | No | Stays this way |

## From the address to a working page

1. CloudFront gets a request, and `apps/web/hosting/app-pages.js` picks the file for its address. The ready pages are in the folder `ready`, and a KeyValueStore has the path of each one.

   | Address | File |
   |---|---|
   | `/` | `ready/index.html`, the Polish list with the open tenders |
   | `/` with filters, or before the first rendering | `index.html`, the Polish list page from the build, without tenders |
   | `/tenders/<id>` | `ready/tenders/<id>/index.html`, the Polish page of that tender |
   | `/tenders/<id>` without a ready page | `tenders/any/index.html`, the Polish details page from the build, without a tender |
   | `/en/` and everything under it | `en/index.csr.html`, an empty page in which the browser renders the app |

2. The browser shows the HTML. A short script in it sets the theme before anything is painted.
3. The app's scripts load, and Angular takes over the elements that are already there instead of creating them again. This is called hydration.
4. The app loads the tenders from the API, also when the page already has them, because they may have changed since.

## Why static pages

There are three places where a page can be rendered:

| | In the browser | On each request (SSR) | Ahead of time (SSG) |
|---|---|---|---|
| What the visitor sees first | An empty page until the scripts have loaded | The page | The page |
| What has to run | Only file storage | A server or a function that renders pages | Only file storage |
| Cost | Doesn't depend on rendering | Grows with the number of visits | Grows with the number of pages that change |
| How fresh the HTML is | Always current | Always current | As of the last time it was rendered |

The data changes about once a day, after the daily run, so rendering the same page again for every visitor would be wasted work. Everything that depends on the visitor, such as marks, filters and the theme, exists only in the browser, so a server couldn't render it any better.

## Decisions in the build

### The pages have no tenders
The build doesn't know them. They change every day, and a deployment doesn't happen every day. So `app.config.server.ts` replaces the requests for tenders with ones that never finish, and the pages are rendered in their loading state. The build doesn't call the API, and never saves an old list or an error.

### One details page for every tender
The addresses of the tenders aren't known during the build either, so they all get the same file. Without it they would get the list's HTML, and the visitor would see the wrong page first.

### Only Polish
The office is Polish, and English is there to show the app to others. `app.routes.server.ts` leaves the rendering of the English pages to the browser. The price is that the two languages are served in different ways. Rendering English too would mean adding its routes there and its files to the routing rule.

### CSS picks what differs between the themes
Every visitor gets the same HTML, and only the script in the browser knows the theme. So the theme switch has the icon and the label for both themes, and `tr-d-none-dark` and `tr-d-none-light` hide the wrong one. If the app picked them, the wrong icon would show until it starts.

### What can't work yet is turned off
Until the app starts, nobody listens to the filters. They are visible but `inert`, so nothing typed too early is lost. The language switch has no address yet, because the rendered page doesn't know which tender or filters the visitor asked for. Both check `IS_SERVER`. A click on the theme switch needs nothing from the address, so Angular keeps it and applies it once the app has started.

### HTML is never cached for long
The scripts and the styles have a hash in their names, so they can be cached for a year. The HTML files keep their names and point to the current scripts, so the browser asks for them every time. Old scripts stay on S3, so a page that is still open keeps working after a deployment.

## Decisions for the tenders' pages (#35)

### How a page is rendered with saved data
The build keeps its server code (`outputMode: 'server'`), and `main.server.ts` exports `renderPage`. It renders an address with Angular's `renderApplication`, and gets the data through `PAGE_DATA`, which only it provides. On the server, `ReadyTendersInfra` takes the place of `TendersInfra`: it gives that data, and without any it never answers, as during the build.

`libs/api/rendering` decides which pages to render, and saves the ones that changed. The backend never imports the web app's code, so `WebPageRenderer` loads the server build from its folder when the job runs. Angular asks for a server entry to keep that build, so `server.ts` is there, and nothing runs it.

Rendering a tender's page takes about 16 ms on a desktop, and the list about 150 ms. The numbers are in #35.

### The browser starts with the same data
The page carries the data it was rendered with, in Angular's `TransferState`. `TendersInfra` gives it first, so the browser's first render shows the same tenders as the HTML, and Angular keeps the elements. Then it loads the current data, so a page that is older than the data corrects itself. Only the first request of a page uses it. [transfer-state.md](transfer-state.md) says why it's `TransferState` under our own keys, and not Angular's HTTP transfer cache.

### What depends on the time or the visitor waits for the app
`HAS_STARTED` is false on the server and in the browser's first render, and true once the app has rendered. Until then, the clock is null and there are no marks. So a page shows the deadline's date but not the days left, every tender counts as open, and no tender is marked. Then the app adds them.

The list leaves out the tenders that were closed when it was rendered, because they stay closed. The browser hides the ones that close later.

### A Lambda function renders them after scoring

| | Lambda after scoring | A daily build on GitHub |
|---|---|---|
| Starts | When scoring succeeds, the way scoring starts after the fetch | AWS needs a GitHub token to start it, or it runs on its own schedule |
| Access | Only inside AWS | GitHub needs access to AWS |
| Work | Only renders the pages | Builds the whole app again to update data |
| Weakness | Angular has to run inside Lambda, for at most 15 minutes | More parts that can fail. GitHub also stops schedules in a public repository without activity for 60 days |

Both cost about the same, so the one with fewer parts wins. The build on GitHub is the fallback if rendering turns out too slow.

The Polish server build is a layer of the function, so Lambda puts its files in `/opt`. It needs no packages besides itself.

### A deployment renders them again
The ready pages point to the scripts of the version they were rendered with. Those stay on S3, so the pages keep working, but without a new rendering they would run the old version until the next daily run. A CDK `Trigger` starts the function when its version changes, after the new files are uploaded. The server build is part of that version, because the stack turns on the flag that counts a function's layers in it.

### The ready pages have their own folder
A deployment uploads the pages of the build to the root of the bucket, and the function saves its pages in `ready`. So a deployment never replaces a ready page with an empty one.

### CloudFront learns from a KeyValueStore which pages are ready
A tender may have no ready page: it was fetched after the last rendering, a rendering failed, or the address is wrong. It has to get the empty details page, not S3's error. CloudFront's error pages apply to the whole site, so they would also replace the API's own 404 answers.

| | KeyValueStore | Lambda@Edge |
|---|---|---|
| How | The function adds the path of every page it publishes, and `app-pages.js` looks it up | A function replaces S3's answer for a missing page with the empty page |
| Where it runs | In the rule that already picks the HTML, in under a millisecond | A second kind of code at the edge, deployed in `us-east-1`, with cold starts |
| Weakness | A second list next to the bucket | Slow to change or remove, and its logs are in every region that served a request |

With the KeyValueStore, every decision about which HTML an address gets stays in one file, which the Playwright tests also run. The store never names a page that isn't there, because a page is uploaded before its path is added. Its value is the page's hash, so the next run knows what changed without reading the bucket.

### Every page is rendered, and only those that differ are uploaded
A new tender, a moved deadline, a new score and a new version of the app all give a different page. Comparing the result needs no list of what changed, and uploads are what costs money. At up to 50 new tenders a day, it should stay at a few cents a month.

This works only if the HTML holds nothing but saved data. "9 days left" would be wrong the next day, so the browser adds it, as well as marks and whether a tender has closed.

### Old pages are kept
They cost almost nothing to store, and links to them keep working. Deleting them would need its own job. Their paths stay in the KeyValueStore too. It holds at most 5 MB, about 50,000 pages, so the job will be needed one day.

### The empty pages from the build stay in use
A list address with filters gets the empty list page, because the full one would show the unfiltered list first. A tender without a page of its own gets the empty details page, and the browser loads it as it does now.

## When you change a page

- Code that runs while a page is created also runs in Node.js, where `localStorage` and other browser APIs don't exist.
- The first render in the browser has to have the same elements as the rendered HTML. Otherwise hydration fails. Angular reports this in full only in a development build.
- What depends on the time or the visitor waits for `HAS_STARTED`, because the pages rendered after the build have tenders in them.
- To see the pages with tenders, run `npm run render-pages`. It renders the saved tenders into `PAGES_FOLDER`. With `PAGES_FOLDER=dist/apps/web/browser/ready`, `npx nx run web:serve-static` serves them the way CloudFront does. Delete the folder before you run the Playwright tests.
- CloudFront runs `app-pages.js` in its own JavaScript engine, which supports less syntax than Node.js. Lint finds destructuring, which has already broken the site once. Before you deploy a change of this file, run it with `aws cloudfront test-function`.
- The folder name `any` is in three places: `app.routes.server.ts`, `app-pages.js` and `tender-radar-stack.ts`. The folder name `ready` is in `site-page-store.ts`, `app-pages.js` and `serve-static.mjs`.
- To see a page as it is before the app starts, build the app, run `npx nx run web:serve-static`, and block `*.js` in the browser's developer tools.
